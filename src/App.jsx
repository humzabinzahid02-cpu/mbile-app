import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, ShoppingBag, Plus, Minus, ArrowLeft, Check, 
  Clock, MapPin, CreditCard, ChevronRight, Phone, 
  MessageSquare, Flame, Star, Sparkles, LogOut, CheckCircle, RotateCcw
} from 'lucide-react';
import { menuItems, TOPPINGS, CRUSTS, SIZES } from './data/pizzaData';
import './App.css';

function App() {
  // Navigation / Screen states
  // 'splash' | 'menu' | 'cart' | 'checkout' | 'tracker'
  const [activeScreen, setActiveScreen] = useState('splash');
  
  // Cart state
  const [cart, setCart] = useState([]);
  
  // Customizer state
  const [customizingItem, setCustomizingItem] = useState(null);
  const [customSize, setCustomSize] = useState('medium');
  const [customCrust, setCustomCrust] = useState('thin');
  const [customToppings, setCustomToppings] = useState([]);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Promo Code states
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoFeedback, setPromoFeedback] = useState(null);

  // Checkout Form states
  const [address, setAddress] = useState({
    street: '123 Pizza Parkway',
    unit: 'Apt 4B',
    city: 'Mozzarella Valley',
    notes: 'Leave at front door and ring bell'
  });
  const [card, setCard] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: ''
  });
  const [cardFlipped, setCardFlipped] = useState(false);

  // Tracker / Order State
  const [timer, setTimer] = useState(25);
  const [orderStatus, setOrderStatus] = useState('received');
  const [carProgress, setCarProgress] = useState(0);

  // Toast Feedback State
  const [toast, setToast] = useState(null);

  // Canvas Reference for animated map
  const canvasRef = useRef(null);

  // Show temp toast helper
  const showToast = (message) => {
    setToast(message);
    setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  // Filter menu items
  const filteredMenuItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Calculate customized pizza price
  const calculateItemPrice = (item, sizeId, crustId, toppingsList) => {
    if (!item.isPizza) return item.price;
    
    const sizeOpt = SIZES.find(s => s.id === sizeId);
    const crustOpt = CRUSTS.find(c => c.id === crustId);
    
    let base = item.price + (sizeOpt ? sizeOpt.priceDiff : 0);
    let crustCost = crustOpt ? crustOpt.price : 0;
    
    let toppingsCost = toppingsList.reduce((acc, tId) => {
      const top = TOPPINGS.find(t => t.id === tId);
      return acc + (top ? top.price : 0);
    }, 0);

    return parseFloat((base + crustCost + toppingsCost).toFixed(2));
  };

  // Open customizer modal
  const handleItemClick = (item) => {
    if (item.isPizza) {
      setCustomizingItem(item);
      setCustomSize('medium');
      setCustomCrust('thin');
      setCustomToppings([]);
    } else {
      // Side or Drink: add to cart immediately
      addToCart(item, 'medium', 'thin', []);
      showToast(`Added ${item.name} to cart!`);
    }
  };

  // Add customized item to cart
  const addToCart = (item, sizeId, crustId, toppingsList) => {
    const finalPrice = calculateItemPrice(item, sizeId, crustId, toppingsList);
    
    // Create detailed spec string
    let specs = [];
    if (item.isPizza) {
      const s = SIZES.find(x => x.id === sizeId);
      const c = CRUSTS.find(x => x.id === crustId);
      specs.push(s.name.split(' ')[0]); // "Personal", "Medium", "Large"
      specs.push(c.name);
      
      const toppingNames = toppingsList.map(tId => {
        const t = TOPPINGS.find(x => x.id === tId);
        return t ? `+${t.name}` : '';
      }).filter(Boolean);
      
      if (toppingNames.length > 0) {
        specs.push(toppingNames.join(', '));
      }
    }

    const specsText = specs.join(' | ');

    // Unique key for exact configuration
    const configKey = `${item.id}-${sizeId}-${crustId}-${toppingsList.sort().join(',')}`;

    setCart(prevCart => {
      const existingIdx = prevCart.findIndex(cartItem => cartItem.configKey === configKey);
      if (existingIdx > -1) {
        const newCart = [...prevCart];
        newCart[existingIdx].quantity += 1;
        return newCart;
      } else {
        return [...prevCart, {
          id: Date.now().toString(),
          configKey,
          menuId: item.id,
          name: item.name,
          basePrice: item.price,
          customPrice: finalPrice,
          specs: specsText,
          quantity: 1,
          isPizza: item.isPizza
        }];
      }
    });
  };

  // Modify Cart Item quantity
  const updateQuantity = (id, delta) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          return newQty <= 0 ? null : { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean);
    });
  };

  // Toggle topping in customizer
  const toggleTopping = (toppingId) => {
    setCustomToppings(prev => 
      prev.includes(toppingId) 
        ? prev.filter(id => id !== toppingId) 
        : [...prev, toppingId]
    );
  };

  // Save customized pizza
  const handleSaveCustomization = () => {
    if (!customizingItem) return;
    addToCart(customizingItem, customSize, customCrust, customToppings);
    showToast(`Added customized ${customizingItem.name}!`);
    setCustomizingItem(null);
  };

  // Apply Coupon Code
  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === 'SLICE20') {
      setAppliedPromo({ code, discountPercent: 20 });
      setPromoFeedback({ text: 'Promo SLICE20 Applied! 20% Off', type: 'success' });
    } else if (code === 'FREEPPA') {
      // Check if soda is in cart
      const hasDrink = cart.some(item => item.menuId.startsWith('drink'));
      if (hasDrink) {
        setAppliedPromo({ code, discountFlat: 2.99 });
        setPromoFeedback({ text: 'Promo FREEPPA Applied! Free drink credit ($2.99)', type: 'success' });
      } else {
        setPromoFeedback({ text: 'Add a drink to your cart to use this code!', type: 'error' });
      }
    } else {
      setPromoFeedback({ text: 'Invalid promo code', type: 'error' });
    }
  };

  // Calculate Order Breakdown
  const subtotal = cart.reduce((acc, item) => acc + (item.customPrice * item.quantity), 0);
  let discount = 0;
  if (appliedPromo) {
    if (appliedPromo.discountPercent) {
      discount = (subtotal * appliedPromo.discountPercent) / 100;
    } else if (appliedPromo.discountFlat) {
      discount = Math.min(subtotal, appliedPromo.discountFlat);
    }
  }
  const tax = subtotal * 0.08;
  const deliveryFee = subtotal > 0 ? 3.99 : 0;
  const grandTotal = Math.max(0, subtotal - discount + tax + deliveryFee);

  // Credit Card Input Format Helpers
  const handleCardNumChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    value = value.substring(0, 16);
    const matches = value.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCard(prev => ({ ...prev, number: parts.join(' ') }));
    } else {
      setCard(prev => ({ ...prev, number: value }));
    }
  };

  const handleExpiryChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.substring(0, 4);
    if (value.length > 2) {
      setCard(prev => ({ ...prev, expiry: `${value.substring(0, 2)}/${value.substring(2, 4)}` }));
    } else {
      setCard(prev => ({ ...prev, expiry: value }));
    }
  };

  // Place Order Action
  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!card.number || card.number.length < 19 || !card.name || !card.expiry || !card.cvv) {
      showToast('Please fill out card details correctly.');
      return;
    }
    // Set up tracking simulations
    setTimer(25);
    setOrderStatus('received');
    setCarProgress(0);
    setActiveScreen('tracker');
  };

  // Reset Order and go back to Menu
  const handleResetOrder = () => {
    setCart([]);
    setAppliedPromo(null);
    setPromoFeedback(null);
    setPromoInput('');
    setCard({ number: '', name: '', expiry: '', cvv: '' });
    setActiveScreen('menu');
  };

  // Countdown timer simulation (Accelerated for demo: 1.5 seconds = 1 minute)
  useEffect(() => {
    if (activeScreen !== 'tracker') return;
    
    const interval = setInterval(() => {
      setTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setOrderStatus('arrived');
          setCarProgress(1.0);
          return 0;
        }
        
        const nextTime = prev - 1;
        
        // Auto progress delivery stages
        if (nextTime <= 20 && nextTime > 5) {
          setOrderStatus('preparing');
        } else if (nextTime <= 5) {
          setOrderStatus('delivering');
        }
        
        return nextTime;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [activeScreen]);

  // Smooth car animation progress update
  useEffect(() => {
    if (activeScreen !== 'tracker' || orderStatus === 'arrived') return;
    
    const interval = setInterval(() => {
      setCarProgress(prev => {
        // Linearly move car from 0 to 1 based on remaining time
        // Since total time is 25 minutes, each second we progress a tiny bit
        const timeFraction = (25 - timer) / 25;
        // Introduce micro-increments for smoother drawing between clock ticks
        const next = prev + 0.003;
        return Math.min(next, timeFraction + 0.04);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [activeScreen, timer, orderStatus]);

  // Map drawing inside Tracker Canvas
  useEffect(() => {
    if (activeScreen !== 'tracker' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // Set resolution dynamically
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    // Road coordinates layout
    const path = [
      { x: 40, y: 130 },
      { x: 120, y: 130 },
      { x: 120, y: 70 },
      { x: 220, y: 70 },
      { x: 220, y: 150 },
      { x: 310, y: 150 }
    ];
    
    const getCarPosition = (p) => {
      let segments = [];
      let totalLength = 0;
      for (let i = 0; i < path.length - 1; i++) {
        const dx = path[i+1].x - path[i].x;
        const dy = path[i+1].y - path[i].y;
        const len = Math.sqrt(dx*dx + dy*dy);
        segments.push({ from: path[i], to: path[i+1], length: len });
        totalLength += len;
      }
      
      let targetDist = p * totalLength;
      let accumulated = 0;
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (accumulated + seg.length >= targetDist) {
          const ratio = (targetDist - accumulated) / seg.length;
          return {
            x: seg.from.x + (seg.to.x - seg.from.x) * ratio,
            y: seg.from.y + (seg.to.y - seg.from.y) * ratio,
            angle: Math.atan2(seg.to.y - seg.from.y, seg.to.x - seg.from.x)
          };
        }
        accumulated += seg.length;
      }
      return { x: path[path.length - 1].x, y: path[path.length - 1].y, angle: 0 };
    };

    // Main draw function
    const drawMap = () => {
      ctx.clearRect(0, 0, rect.width, rect.height);
      
      // Grid lines
      ctx.strokeStyle = '#202026';
      ctx.lineWidth = 1;
      for (let x = 0; x < rect.width; x += 25) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, rect.height); ctx.stroke();
      }
      for (let y = 0; y < rect.height; y += 25) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(rect.width, y); ctx.stroke();
      }
      
      // Parks & Green Areas
      ctx.fillStyle = '#0f2619';
      ctx.beginPath();
      ctx.arc(60, 40, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f2619';
      ctx.beginPath();
      ctx.arc(280, 50, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f2619';
      ctx.beginPath();
      ctx.fillRect(150, 110, 40, 30);
      ctx.fill();
      
      // Roads (Grey background line)
      ctx.strokeStyle = '#2b2b35';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.stroke();

      // Yellow dotted middle line
      ctx.strokeStyle = '#ffb600';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Pizza Store Pin
      ctx.fillStyle = '#ff4d24';
      ctx.beginPath();
      ctx.arc(path[0].x, path[0].y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px var(--font-heading)';
      ctx.fillText('🍕 Slice & Sizzle', path[0].x - 30, path[0].y - 12);
      
      // Customer House Pin
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(path[path.length - 1].x, path[path.length - 1].y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px var(--font-heading)';
      ctx.fillText('🏠 Your Home', path[path.length - 1].x - 24, path[path.length - 1].y - 12);
      
      // Car Icon
      const carPos = getCarPosition(carProgress);
      ctx.save();
      ctx.translate(carPos.x, carPos.y);
      ctx.rotate(carPos.angle);
      
      // Draw a small cute pizza delivery scooter/car
      ctx.fillStyle = '#ff4d24';
      ctx.fillRect(-6, -4, 12, 8); // scooter body
      ctx.fillStyle = '#ffb600';
      ctx.fillRect(2, -3, 3, 6); // headlight
      
      // Pizza box on back of scooter
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 0.5;
      ctx.fillRect(-8, -5, 5, 10);
      ctx.strokeRect(-8, -5, 5, 10);
      ctx.fillStyle = '#ff4d24';
      ctx.font = '6px sans-serif';
      ctx.fillText('🍕', -8, 2);
      
      ctx.restore();
    };

    drawMap();
  }, [activeScreen, carProgress]);

  // Clock dynamic hook
  const [systemTime, setSystemTime] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      setSystemTime(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="desktop-wrapper">
      {/* Toast popup */}
      {toast && <div className="toast-feedback">{toast}</div>}

      <div className="phone-container">
        {/* Notch details */}
        <div className="phone-island"></div>
        
        {/* iOS status bar */}
        <div className="phone-status-bar">
          <span>{systemTime || '12:00'}</span>
          <div className="status-right">
            <svg style={{width:'14px', height:'14px'}} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l1.9-1.9C9.07 19.58 10.48 20 12 20c4.97 0 9-4.03 9-9s-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/>
            </svg>
            <div className="battery-icon">
              <div className="battery-level"></div>
            </div>
          </div>
        </div>

        <div className="app-viewport">
          
          {/* SCREEN 1: SPLASH SCREEN */}
          {activeScreen === 'splash' && (
            <div className="splash-screen" style={{ backgroundImage: `url('/images/splash.png')` }}>
              <div className="splash-content">
                <div className="splash-logo">
                  <Flame size={28} fill="var(--primary)" color="var(--primary)" />
                  SLICE & <span>SIZZLE</span>
                </div>
                <h1 className="splash-tagline">Satisfy Your Pizza Cravings Instantly</h1>
                <p className="splash-desc">
                  Fresh gourmet toppings, organic crust, and lightning fast delivery straight to your doorstep.
                </p>
                <button 
                  className="btn btn-primary splash-btn"
                  onClick={() => setActiveScreen('menu')}
                >
                  Get Started <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 2: MAIN MENU */}
          {activeScreen === 'menu' && (
            <>
              <div className="app-header">
                <div className="splash-logo" style={{fontSize: '18px'}}>
                  <Flame size={18} fill="var(--primary)" color="var(--primary)" />
                  Slice & <span>Sizzle</span>
                </div>
                <button 
                  className="btn-icon-only" 
                  style={{position: 'relative'}} 
                  onClick={() => setActiveScreen('cart')}
                >
                  <ShoppingBag size={20} />
                  {cart.length > 0 && <span className="cart-badge">{cart.reduce((a,c) => a+c.quantity, 0)}</span>}
                </button>
              </div>
              
              <div className="scrollable">
                <div className="menu-welcome">
                  <h3>Hungry?</h3>
                  <h2>Order the Best Slice</h2>
                </div>

                <div className="search-container">
                  <Search size={18} color="var(--text-muted)" />
                  <input 
                    className="search-input"
                    type="text" 
                    placeholder="Search pizzas, sides, drinks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="categories-container">
                  {['All', 'Popular', 'Meat Lovers', 'Veggie', 'Sides', 'Drinks'].map(cat => (
                    <button
                      key={cat}
                      className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <h3 className="menu-list-header">Menu Items</h3>
                <div className="menu-grid">
                  {filteredMenuItems.map(item => (
                    <div 
                      key={item.id} 
                      className="menu-card"
                      onClick={() => handleItemClick(item)}
                    >
                      {item.image ? (
                        <img className="menu-card-img" src={item.image} alt={item.name} />
                      ) : (
                        <div className="menu-card-img-placeholder">
                          <Sparkles size={28} />
                        </div>
                      )}
                      
                      <div className="menu-card-details">
                        <div className="menu-card-header">
                          <div className="rating-badge">
                            <Star size={11} fill="var(--accent)" color="var(--accent)" />
                            {item.rating} ({item.reviews})
                          </div>
                          <h4 className="menu-card-name">{item.name}</h4>
                          <p className="menu-card-desc">{item.description}</p>
                        </div>
                        
                        <div className="menu-card-footer">
                          <span className="menu-card-price">${item.price.toFixed(2)}</span>
                          <button className="btn-card-add">
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredMenuItems.length === 0 && (
                    <p style={{textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '20px'}}>
                      No menu items found.
                    </p>
                  )}
                </div>
              </div>

              {/* Bottom Nav Bar */}
              <div className="bottom-nav">
                <button className="nav-item active">
                  <Flame size={20} />
                  <span>Menu</span>
                </button>
                <button className="nav-item" onClick={() => setActiveScreen('cart')}>
                  <div style={{position: 'relative'}}>
                    <ShoppingBag size={20} />
                    {cart.length > 0 && <span className="cart-badge">{cart.reduce((a,c) => a+c.quantity, 0)}</span>}
                  </div>
                  <span>Cart</span>
                </button>
                <button className="nav-item" onClick={() => {
                  if (cart.length > 0) setActiveScreen('checkout');
                  else showToast('Add items to cart to checkout');
                }}>
                  <CreditCard size={20} />
                  <span>Pay</span>
                </button>
              </div>
            </>
          )}

          {/* SCREEN 3: CART SCREEN */}
          {activeScreen === 'cart' && (
            <>
              <div className="app-header">
                <button className="btn-icon-only" onClick={() => setActiveScreen('menu')}>
                  <ArrowLeft size={20} />
                </button>
                <span className="header-title">My Cart</span>
                <div style={{width: '44px'}}></div>
              </div>

              <div className="scrollable">
                {cart.length === 0 ? (
                  <div className="cart-empty-state">
                    <ShoppingBag size={64} color="var(--text-muted)" style={{opacity: 0.5}} />
                    <h3 className="cart-empty-title">Your Cart is Empty</h3>
                    <p className="cart-empty-text">
                      Browse our menu of piping hot pizzas, custom slices, side kicks, and chilled drinks.
                    </p>
                    <button className="btn btn-primary" onClick={() => setActiveScreen('menu')}>
                      Explore Menu
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{marginBottom: '16px'}}>
                      {cart.map(item => (
                        <div key={item.id} className="cart-item-row">
                          <div className="cart-item-details">
                            <h4 className="cart-item-name">{item.name}</h4>
                            {item.specs && <p className="cart-item-specs">{item.specs}</p>}
                            <p className="cart-item-price">${(item.customPrice * item.quantity).toFixed(2)}</p>
                          </div>
                          
                          <div className="qty-counter">
                            <button className="qty-btn" onClick={() => updateQuantity(item.id, -1)}>
                              <Minus size={12} />
                            </button>
                            <span className="qty-val">{item.quantity}</span>
                            <button className="qty-btn" onClick={() => updateQuantity(item.id, 1)}>
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Promo Section */}
                    <div className="cart-promo-section">
                      <input 
                        className="promo-input" 
                        type="text" 
                        placeholder="Enter Promo (SLICE20, FREEPPA)"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                      />
                      <button 
                        className={`btn-promo-apply ${promoInput ? 'active' : ''}`}
                        onClick={handleApplyPromo}
                      >
                        Apply
                      </button>
                    </div>
                    {promoFeedback && (
                      <p className={`promo-feedback ${promoFeedback.type}`}>
                        {promoFeedback.text}
                      </p>
                    )}

                    {/* Summary Block */}
                    <div className="cart-summary-block">
                      <div className="summary-row">
                        <span>Subtotal</span>
                        <span>${subtotal.toFixed(2)}</span>
                      </div>
                      {discount > 0 && (
                        <div className="summary-row discount">
                          <span>Discount ({appliedPromo?.code})</span>
                          <span>-${discount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="summary-row">
                        <span>Tax (8%)</span>
                        <span>${tax.toFixed(2)}</span>
                      </div>
                      <div className="summary-row">
                        <span>Delivery Fee</span>
                        <span>${deliveryFee.toFixed(2)}</span>
                      </div>
                      <div className="summary-row total">
                        <span>Total Amount</span>
                        <span>${grandTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="cart-checkout-btn-bar">
                      <button 
                        className="btn btn-primary" 
                        style={{width: '100%'}}
                        onClick={() => setActiveScreen('checkout')}
                      >
                        Proceed to Checkout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {/* SCREEN 4: CHECKOUT SCREEN */}
          {activeScreen === 'checkout' && (
            <>
              <div className="app-header">
                <button className="btn-icon-only" onClick={() => setActiveScreen('cart')}>
                  <ArrowLeft size={20} />
                </button>
                <span className="header-title">Checkout</span>
                <div style={{width: '44px'}}></div>
              </div>

              <div className="scrollable">
                {/* Dynamic Credit Card Visualizer */}
                <div className="card-container" onClick={() => setCardFlipped(!cardFlipped)}>
                  <div className={`credit-card ${cardFlipped ? 'flipped' : ''}`}>
                    {/* FRONT */}
                    <div className="card-front">
                      <div className="card-front-header">
                        <span className="card-logo">SLICE & <span>SIZZLE</span></span>
                        <CreditCard size={28} opacity={0.8} />
                      </div>
                      <div className="card-chip"></div>
                      <div className="card-number">
                        {card.number || 'XXXX XXXX XXXX XXXX'}
                      </div>
                      <div className="card-info-row">
                        <div>
                          <div className="card-label">Card Holder</div>
                          <div className="card-val">{card.name || 'YOUR NAME'}</div>
                        </div>
                        <div>
                          <div className="card-label">Expires</div>
                          <div className="card-val">{card.expiry || 'MM/YY'}</div>
                        </div>
                      </div>
                    </div>
                    {/* BACK */}
                    <div className="card-back">
                      <div className="card-magnetic-strip"></div>
                      <div className="card-signature-area">
                        <div className="card-cvv-text">{card.cvv || '***'}</div>
                      </div>
                      <div style={{padding: '0 20px', fontSize: '9px', color: 'var(--text-muted)', textAlign: 'center'}}>
                        Authorized signature only. Secure mock pizza engine.
                      </div>
                    </div>
                  </div>
                </div>

                <form onSubmit={handlePlaceOrder}>
                  {/* Delivery Address */}
                  <div className="checkout-form-section">
                    <h4 className="checkout-section-title">Delivery Details</h4>
                    <div className="checkout-form-group">
                      <input 
                        className="checkout-input"
                        type="text" 
                        placeholder="Street Address" 
                        required
                        value={address.street}
                        onChange={(e) => setAddress(prev => ({...prev, street: e.target.value}))}
                      />
                      <div className="checkout-input-row">
                        <input 
                          className="checkout-input"
                          type="text" 
                          placeholder="Apt, Suite, Unit" 
                          value={address.unit}
                          onChange={(e) => setAddress(prev => ({...prev, unit: e.target.value}))}
                        />
                        <input 
                          className="checkout-input"
                          type="text" 
                          placeholder="City" 
                          required
                          value={address.city}
                          onChange={(e) => setAddress(prev => ({...prev, city: e.target.value}))}
                        />
                      </div>
                      <input 
                        className="checkout-input"
                        type="text" 
                        placeholder="Delivery Instructions" 
                        value={address.notes}
                        onChange={(e) => setAddress(prev => ({...prev, notes: e.target.value}))}
                      />
                    </div>
                  </div>

                  {/* Card Payment */}
                  <div className="checkout-form-section">
                    <h4 className="checkout-section-title">Payment Info (Mock Card)</h4>
                    <div className="checkout-form-group">
                      <input 
                        className="checkout-input"
                        type="text" 
                        placeholder="Card Number" 
                        required
                        value={card.number}
                        onChange={handleCardNumChange}
                        onFocus={() => setCardFlipped(false)}
                      />
                      <input 
                        className="checkout-input"
                        type="text" 
                        placeholder="Cardholder Name" 
                        required
                        value={card.name}
                        onChange={(e) => setCard(prev => ({...prev, name: e.target.value}))}
                        onFocus={() => setCardFlipped(false)}
                      />
                      <div className="checkout-input-row">
                        <input 
                          className="checkout-input"
                          type="text" 
                          placeholder="MM/YY" 
                          required
                          value={card.expiry}
                          onChange={handleExpiryChange}
                          onFocus={() => setCardFlipped(false)}
                        />
                        <input 
                          className="checkout-input"
                          type="text" 
                          placeholder="CVV" 
                          maxLength="3"
                          required
                          value={card.cvv}
                          onChange={(e) => setCard(prev => ({...prev, cvv: e.target.value.replace(/\D/g, '')}))}
                          onFocus={() => setCardFlipped(true)}
                          onBlur={() => setCardFlipped(false)}
                        />
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn btn-primary" 
                    style={{width: '100%', marginTop: '10px'}}
                  >
                    Pay & Place Order (${grandTotal.toFixed(2)})
                  </button>
                </form>
              </div>
            </>
          )}

          {/* SCREEN 5: LIVE ORDER TRACKER */}
          {activeScreen === 'tracker' && (
            <>
              <div className="app-header">
                <div style={{width: '44px'}}></div>
                <span className="header-title">Order Status</span>
                <div style={{width: '44px'}}></div>
              </div>

              <div className="scrollable">
                <div className="tracker-status-block">
                  <div className="tracker-time">
                    {orderStatus === 'arrived' ? 'Delivered' : `${timer} Mins`}
                  </div>
                  <p className="tracker-desc">
                    {orderStatus === 'received' && 'We have received your order!'}
                    {orderStatus === 'preparing' && 'Our chef is preparing your piping hot slices...'}
                    {orderStatus === 'delivering' && 'Out for delivery! Marco is speeding your way.'}
                    {orderStatus === 'arrived' && 'Your hot pizza is at your door. Enjoy! 🍕'}
                  </p>
                </div>

                {/* Progress bar timeline */}
                <div className="tracker-timeline">
                  <div 
                    className="timeline-progress-bar"
                    style={{
                      width: orderStatus === 'received' ? '12.5%' : 
                             orderStatus === 'preparing' ? '50%' : 
                             orderStatus === 'delivering' ? '87.5%' : '100%'
                    }}
                  ></div>
                  
                  {/* Step 1: Received */}
                  <div className={`timeline-step ${orderStatus !== 'received' ? 'completed' : 'active'}`}>
                    <div className="step-bubble">
                      <Check size={14} />
                    </div>
                    <span className="step-label">Ordered</span>
                  </div>

                  {/* Step 2: Prep */}
                  <div className={`timeline-step ${
                    orderStatus === 'received' ? '' : 
                    orderStatus === 'preparing' ? 'active' : 'completed'
                  }`}>
                    <div className="step-bubble">
                      <Flame size={14} fill={orderStatus === 'preparing' ? 'var(--primary)' : 'none'} />
                    </div>
                    <span className="step-label">Baking</span>
                  </div>

                  {/* Step 3: Transit */}
                  <div className={`timeline-step ${
                    (orderStatus === 'received' || orderStatus === 'preparing') ? '' : 
                    orderStatus === 'delivering' ? 'active' : 'completed'
                  }`}>
                    <div className="step-bubble">
                      <Clock size={14} />
                    </div>
                    <span className="step-label">Transit</span>
                  </div>

                  {/* Step 4: Arrived */}
                  <div className={`timeline-step ${orderStatus === 'arrived' ? 'completed active' : ''}`}>
                    <div className="step-bubble">
                      <MapPin size={14} />
                    </div>
                    <span className="step-label">Arrived</span>
                  </div>
                </div>

                {/* Animated Canvas Map */}
                <div className="map-canvas-container">
                  <canvas ref={canvasRef} className="map-canvas"></canvas>
                </div>

                {/* Driver Info details */}
                <div className="driver-card">
                  <div className="driver-avatar">M</div>
                  <div className="driver-info">
                    <h4 className="driver-name">Marco (Driver)</h4>
                    <p className="driver-subtext">
                      {orderStatus === 'arrived' ? 'Delivered successfully' : 'Delivering via Electric Scooter'}
                    </p>
                  </div>
                  <div className="driver-actions">
                    <button className="btn-icon-only" onClick={() => showToast('Calling Marco... (Mock)')}>
                      <Phone size={16} />
                    </button>
                    <button className="btn-icon-only" onClick={() => showToast('Messaging Marco... (Mock)')}>
                      <MessageSquare size={16} />
                    </button>
                  </div>
                </div>

                {orderStatus === 'arrived' && (
                  <button 
                    className="btn btn-secondary" 
                    style={{width: '100%', marginTop: '24px'}}
                    onClick={handleResetOrder}
                  >
                    <RotateCcw size={16} /> Order Another Pizza
                  </button>
                )}
              </div>
            </>
          )}

          {/* MOCK HARDWARE HOME BUTTON (Not visible in fullscreen mobile) */}
          <div className="phone-home-indicator"></div>
        </div>

        {/* SCREEN 3.5: CUSTOMIZER MODAL OVERLAY */}
        {customizingItem && (
          <div className="modal-overlay" onClick={() => setCustomizingItem(null)}>
            <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title-desc">
                  <h3 className="modal-title">Customize {customizingItem.name}</h3>
                  <span className="modal-subtitle">Configure your size, crust, and toppings</span>
                </div>
                <button className="btn-icon-only" onClick={() => setCustomizingItem(null)}>
                  <Plus style={{transform: 'rotate(45deg)'}} size={20} />
                </button>
              </div>

              <div className="customizer-body">
                {/* 1. Size Selection */}
                <div className="custom-section">
                  <h4 className="custom-section-title">Select Size</h4>
                  <div className="size-selector-grid">
                    {SIZES.map(s => (
                      <div 
                        key={s.id} 
                        className={`selector-option-box ${customSize === s.id ? 'active' : ''}`}
                        onClick={() => setCustomSize(s.id)}
                      >
                        <span className="size-label">{s.name.split(' ')[0]}</span>
                        <span className="size-sublabel">{s.name.split(' ')[1]}</span>
                        <span className="size-sublabel" style={{color: 'var(--accent)'}}>{s.priceText}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Crust Selection */}
                <div className="custom-section">
                  <h4 className="custom-section-title">Select Crust</h4>
                  <div className="crust-selector-list">
                    {CRUSTS.map(c => (
                      <div 
                        key={c.id} 
                        className={`crust-option-row ${customCrust === c.id ? 'active' : ''}`}
                        onClick={() => setCustomCrust(c.id)}
                      >
                        <div className="crust-info">
                          <span className="crust-name">{c.name}</span>
                          {c.price > 0 && <span className="crust-price extra">+${c.price.toFixed(2)}</span>}
                        </div>
                        <div className="radio-dot"></div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Extra Toppings Selection */}
                <div className="custom-section">
                  <h4 className="custom-section-title">
                    Add Extra Toppings <span>+$1.00 to +$1.75 each</span>
                  </h4>
                  <div className="toppings-grid">
                    {TOPPINGS.map(top => {
                      const isSelected = customToppings.includes(top.id);
                      return (
                        <div 
                          key={top.id} 
                          className={`topping-card ${isSelected ? 'active' : ''}`}
                          onClick={() => toggleTopping(top.id)}
                        >
                          <div className="topping-details">
                            <span className="topping-name">{top.name}</span>
                            <span className="topping-price">+${top.price.toFixed(2)}</span>
                          </div>
                          <div className="topping-checkbox">
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Customizer Footer */}
              <div className="customizer-footer">
                <div className="customizer-total-block">
                  <span className="customizer-total-label">Subtotal</span>
                  <span className="customizer-total-val">
                    ${calculateItemPrice(customizingItem, customSize, customCrust, customToppings).toFixed(2)}
                  </span>
                </div>
                <button 
                  className="btn btn-primary"
                  onClick={handleSaveCustomization}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        )}
        
      </div>
    </div>
  );
}

export default App;
