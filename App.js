import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Modal, 
  Image, 
  Animated, 
  SafeAreaView, 
  Dimensions, 
  KeyboardAvoidingView, 
  Platform 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path, Circle, Rect, Text as SvgText, G } from 'react-native-svg';
import { 
  Search, ShoppingBag, Plus, Minus, ArrowLeft, Check, 
  Clock, MapPin, CreditCard, ChevronRight, Phone, 
  MessageSquare, Flame, Star, Sparkles, RotateCcw
} from 'lucide-react-native';
import { menuItems, TOPPINGS, CRUSTS, SIZES } from './src/data/pizzaData';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const theme = {
  bgDeep: '#08080a',
  bgDark: '#121216',
  bgCard: '#1c1c24',
  bgInput: '#252530',
  primary: '#ff4d24',
  primaryGlow: 'rgba(255, 77, 36, 0.25)',
  accent: '#ffb600',
  textPrimary: '#ffffff',
  textSecondary: '#a0a0ab',
  textMuted: '#6b6b7a',
  border: 'rgba(255, 255, 255, 0.08)',
  green: '#10b981',
  red: '#ef4444',
  cardGlow: 'rgba(255, 77, 36, 0.15)'
};

export default function App() {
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

  // Credit Card Flip Animation
  const flipAnimation = useRef(new Animated.Value(0)).current;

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

  // Open customizer modal or add side/drink
  const handleItemClick = (item) => {
    if (item.isPizza) {
      setCustomizingItem(item);
      setCustomSize('medium');
      setCustomCrust('thin');
      setCustomToppings([]);
    } else {
      addToCart(item, 'medium', 'thin', []);
      showToast(`Added ${item.name} to cart!`);
    }
  };

  // Add customized item to cart
  const addToCart = (item, sizeId, crustId, toppingsList) => {
    const finalPrice = calculateItemPrice(item, sizeId, crustId, toppingsList);
    
    let specs = [];
    if (item.isPizza) {
      const s = SIZES.find(x => x.id === sizeId);
      const c = CRUSTS.find(x => x.id === crustId);
      specs.push(s.name.split(' ')[0]);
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

  // Credit Card Format Helpers
  const handleCardNumChange = (text) => {
    let cleaned = text.replace(/\D/g, '').substring(0, 16);
    let parts = [];
    for (let i = 0; i < cleaned.length; i += 4) {
      parts.push(cleaned.substring(i, i + 4));
    }
    setCard(prev => ({ ...prev, number: parts.join(' ') }));
  };

  const handleExpiryChange = (text) => {
    let cleaned = text.replace(/\D/g, '').substring(0, 4);
    if (cleaned.length > 2) {
      setCard(prev => ({ ...prev, expiry: `${cleaned.substring(0, 2)}/${cleaned.substring(2, 4)}` }));
    } else {
      setCard(prev => ({ ...prev, expiry: cleaned }));
    }
  };

  // Place Order Action
  const handlePlaceOrder = () => {
    if (!card.number || card.number.length < 19 || !card.name || !card.expiry || !card.cvv) {
      showToast('Please fill out card details correctly.');
      return;
    }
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

  // Order Tracker - Timer Count Down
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

  // Order Tracker - Scooter progress updates
  useEffect(() => {
    if (activeScreen !== 'tracker' || orderStatus === 'arrived') return;
    
    const interval = setInterval(() => {
      setCarProgress(prev => {
        const timeFraction = (25 - timer) / 25;
        const next = prev + 0.003;
        return Math.min(next, timeFraction + 0.04);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [activeScreen, timer, orderStatus]);

  // Credit Card Flip trigger
  useEffect(() => {
    Animated.spring(flipAnimation, {
      toValue: cardFlipped ? 180 : 0,
      friction: 8,
      tension: 10,
      useNativeDriver: true
    }).start();
  }, [cardFlipped]);

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg']
  });

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg']
  });

  // Scooter Vector Path Coordinates
  const roadPath = [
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
    for (let i = 0; i < roadPath.length - 1; i++) {
      const dx = roadPath[i+1].x - roadPath[i].x;
      const dy = roadPath[i+1].y - roadPath[i].y;
      const len = Math.sqrt(dx*dx + dy*dy);
      segments.push({ from: roadPath[i], to: roadPath[i+1], length: len });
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
    return { x: roadPath[roadPath.length - 1].x, y: roadPath[roadPath.length - 1].y, angle: 0 };
  };

  const carPos = getCarPosition(carProgress);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      
      {/* Toast Alert popup */}
      {toast && (
        <View style={styles.toastContainer}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      {/* SCREEN 1: SPLASH SCREEN */}
      {activeScreen === 'splash' && (
        <View style={styles.splashContainer}>
          <Image 
            source={require('./assets/images/splash.png')} 
            style={styles.splashBg} 
            resizeMode="cover"
          />
          <View style={styles.splashOverlay} />
          
          <View style={styles.splashContent}>
            <View style={styles.splashLogoContainer}>
              <Flame size={32} color={theme.primary} fill={theme.primary} />
              <Text style={styles.splashLogoText}>SLICE & <Text style={{color: theme.primary}}>SIZZLE</Text></Text>
            </View>
            <Text style={styles.splashTagline}>Satisfy Your Pizza Cravings Instantly</Text>
            <Text style={styles.splashDesc}>
              Fresh gourmet toppings, organic crust, and lightning fast delivery straight to your doorstep.
            </Text>
            <TouchableOpacity 
              style={styles.splashBtn}
              activeOpacity={0.8}
              onPress={() => setActiveScreen('menu')}
            >
              <Text style={styles.splashBtnText}>Get Started</Text>
              <ChevronRight size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* SCREEN 2: MAIN MENU */}
      {activeScreen === 'menu' && (
        <View style={styles.screenFlexContainer}>
          {/* Header */}
          <View style={styles.appHeader}>
            <View style={styles.headerLogo}>
              <Flame size={22} color={theme.primary} fill={theme.primary} />
              <Text style={styles.headerLogoText}>Slice & <Text style={{color: theme.primary}}>Sizzle</Text></Text>
            </View>
            <TouchableOpacity 
              style={styles.cartHeaderBtn}
              onPress={() => setActiveScreen('cart')}
            >
              <ShoppingBag size={22} color="#fff" />
              {cart.length > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cart.reduce((a,c) => a+c.quantity, 0)}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Scroll Content */}
          <ScrollView 
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={styles.menuScrollContent}
          >
            <View style={styles.welcomeBlock}>
              <Text style={styles.welcomeSubtitle}>Hungry?</Text>
              <Text style={styles.welcomeTitle}>Order the Best Slice</Text>
            </View>

            {/* Search Input */}
            <View style={styles.searchBar}>
              <Search size={20} color={theme.textMuted} />
              <TextInput 
                style={styles.searchInput}
                placeholder="Search pizzas, sides, drinks..."
                placeholderTextColor={theme.textMuted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {/* Category horizontal selector */}
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScroll}
            >
              {['All', 'Popular', 'Meat Lovers', 'Veggie', 'Sides', 'Drinks'].map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryPill, selectedCategory === cat && styles.categoryPillActive]}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Text style={[styles.categoryText, selectedCategory === cat && styles.categoryTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.listHeader}>Menu Items</Text>
            
            {/* Grid of Items */}
            <View style={styles.menuGrid}>
              {filteredMenuItems.map(item => (
                <TouchableOpacity 
                  key={item.id}
                  style={styles.menuCard}
                  activeOpacity={0.9}
                  onPress={() => handleItemClick(item)}
                >
                  {item.image ? (
                    <Image source={item.image} style={styles.cardImage} resizeMode="cover" />
                  ) : (
                    <View style={styles.cardImagePlaceholder}>
                      <Sparkles size={36} color={theme.textMuted} />
                    </View>
                  )}

                  <View style={styles.cardDetails}>
                    <View style={styles.cardHeaderRow}>
                      <View style={styles.ratingBadge}>
                        <Star size={11} color={theme.accent} fill={theme.accent} />
                        <Text style={styles.ratingText}>{item.rating} ({item.reviews})</Text>
                      </View>
                    </View>
                    <Text style={styles.cardName}>{item.name}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
                    
                    <View style={styles.cardFooter}>
                      <Text style={styles.cardPrice}>${item.price.toFixed(2)}</Text>
                      <View style={styles.addBtnCircle}>
                        <Plus size={16} color="#fff" />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
              {filteredMenuItems.length === 0 && (
                <Text style={styles.emptyGridText}>No menu items found.</Text>
              )}
            </View>
          </ScrollView>

          {/* Bottom Navigation */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navItem}>
              <Flame size={22} color={theme.primary} />
              <Text style={[styles.navText, {color: theme.primary}]}>Menu</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navItem} onPress={() => setActiveScreen('cart')}>
              <View>
                <ShoppingBag size={22} color={theme.textSecondary} />
                {cart.length > 0 && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>{cart.reduce((a,c) => a+c.quantity, 0)}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.navText}>Cart</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.navItem} 
              onPress={() => {
                if (cart.length > 0) setActiveScreen('checkout');
                else showToast('Add items to cart to checkout');
              }}
            >
              <CreditCard size={22} color={theme.textSecondary} />
              <Text style={styles.navText}>Pay</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* SCREEN 3: CART SCREEN */}
      {activeScreen === 'cart' && (
        <View style={styles.screenFlexContainer}>
          {/* Header */}
          <View style={styles.appHeader}>
            <TouchableOpacity onPress={() => setActiveScreen('menu')} style={styles.backBtn}>
              <ArrowLeft size={22} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Cart</Text>
            <View style={{width: 44}} />
          </View>

          {cart.length === 0 ? (
            <View style={styles.cartEmptyState}>
              <ShoppingBag size={72} color={theme.textMuted} style={{opacity: 0.5}} />
              <Text style={styles.cartEmptyTitle}>Your Cart is Empty</Text>
              <Text style={styles.cartEmptyText}>
                Browse our menu of piping hot pizzas, custom slices, side kicks, and chilled drinks.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveScreen('menu')}>
                <Text style={styles.primaryBtnText}>Explore Menu</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
              style={{flex: 1}}
            >
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.cartContainer}>
                {/* Cart Rows */}
                <View style={styles.cartList}>
                  {cart.map(item => (
                    <View key={item.id} style={styles.cartItemRow}>
                      <View style={styles.cartItemDetails}>
                        <Text style={styles.cartItemName}>{item.name}</Text>
                        {item.specs ? <Text style={styles.cartItemSpecs}>{item.specs}</Text> : null}
                        <Text style={styles.cartItemPrice}>${(item.customPrice * item.quantity).toFixed(2)}</Text>
                      </View>
                      
                      <View style={styles.qtyCounter}>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, -1)}>
                          <Minus size={12} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{item.quantity}</Text>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => updateQuantity(item.id, 1)}>
                          <Plus size={12} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Promo Code Entry */}
                <View style={styles.promoSection}>
                  <TextInput 
                    style={styles.promoInput}
                    placeholder="Enter Promo (SLICE20, FREEPPA)"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="characters"
                    value={promoInput}
                    onChangeText={setPromoInput}
                  />
                  <TouchableOpacity 
                    style={[styles.promoApplyBtn, !!promoInput && styles.promoApplyBtnActive]}
                    onPress={handleApplyPromo}
                  >
                    <Text style={styles.promoApplyBtnText}>Apply</Text>
                  </TouchableOpacity>
                </View>
                {promoFeedback ? (
                  <Text style={[styles.promoFeedbackText, promoFeedback.type === 'success' ? {color: theme.green} : {color: theme.red}]}>
                    {promoFeedback.text}
                  </Text>
                ) : null}

                {/* Pricing Summary */}
                <View style={styles.summaryBlock}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Subtotal</Text>
                    <Text style={styles.summaryVal}>${subtotal.toFixed(2)}</Text>
                  </View>
                  {discount > 0 && (
                    <View style={styles.summaryRow}>
                      <Text style={[styles.summaryLabel, {color: theme.green}]}>Discount ({appliedPromo?.code})</Text>
                      <Text style={[styles.summaryVal, {color: theme.green}]}>-${discount.toFixed(2)}</Text>
                    </View>
                  )}
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Tax (8%)</Text>
                    <Text style={styles.summaryVal}>${tax.toFixed(2)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery Fee</Text>
                    <Text style={styles.summaryVal}>${deliveryFee.toFixed(2)}</Text>
                  </View>
                  <View style={[styles.summaryRow, styles.summaryTotalRow]}>
                    <Text style={styles.summaryTotalLabel}>Total Amount</Text>
                    <Text style={styles.summaryTotalVal}>${grandTotal.toFixed(2)}</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={[styles.primaryBtn, {marginTop: 20, marginBottom: 30}]}
                  onPress={() => setActiveScreen('checkout')}
                >
                  <Text style={styles.primaryBtnText}>Proceed to Checkout</Text>
                </TouchableOpacity>
              </ScrollView>
            </KeyboardAvoidingView>
          )}
        </View>
      )}

      {/* SCREEN 4: CHECKOUT SCREEN */}
      {activeScreen === 'checkout' && (
        <View style={styles.screenFlexContainer}>
          {/* Header */}
          <View style={styles.appHeader}>
            <TouchableOpacity onPress={() => setActiveScreen('cart')} style={styles.backBtn}>
              <ArrowLeft size={22} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Checkout</Text>
            <View style={{width: 44}} />
          </View>

          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            style={{flex: 1}}
          >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.checkoutContainer}>
              {/* Credit Card Animating Visualizer */}
              <TouchableOpacity 
                activeOpacity={0.9} 
                style={styles.cardContainer} 
                onPress={() => setCardFlipped(!cardFlipped)}
              >
                {/* Card Front */}
                <Animated.View style={[styles.creditCard, frontAnimatedStyle, {backfaceVisibility: 'hidden'}]}>
                  <View style={styles.cardFrontHeader}>
                    <Text style={styles.cardLogo}>SLICE & <Text style={{color: theme.primary}}>SIZZLE</Text></Text>
                    <CreditCard size={28} color="#fff" style={{opacity: 0.8}} />
                  </View>
                  <View style={styles.cardChip} />
                  <Text style={styles.cardNumberText}>{card.number || 'XXXX XXXX XXXX XXXX'}</Text>
                  <View style={styles.cardInfoRow}>
                    <View>
                      <Text style={styles.cardLabel}>Card Holder</Text>
                      <Text style={styles.cardValText}>{card.name.toUpperCase() || 'YOUR NAME'}</Text>
                    </View>
                    <View style={{alignItems: 'flex-end'}}>
                      <Text style={styles.cardLabel}>Expires</Text>
                      <Text style={styles.cardValText}>{card.expiry || 'MM/YY'}</Text>
                    </View>
                  </View>
                </Animated.View>

                {/* Card Back */}
                <Animated.View style={[styles.creditCard, styles.creditCardBack, backAnimatedStyle, {backfaceVisibility: 'hidden'}]}>
                  <View style={styles.cardMagneticStrip} />
                  <View style={styles.cardSignatureArea}>
                    <Text style={styles.cardCvvText}>{card.cvv || '***'}</Text>
                  </View>
                  <Text style={styles.cardBackTerms}>
                    Authorized signature only. Secure mock pizza engine.
                  </Text>
                </Animated.View>
              </TouchableOpacity>

              <Text style={styles.checkoutSectionTitle}>Delivery Details</Text>
              <View style={styles.formGroup}>
                <TextInput 
                  style={styles.formInput} 
                  placeholder="Street Address" 
                  placeholderTextColor={theme.textMuted}
                  value={address.street}
                  onChangeText={(text) => setAddress(prev => ({...prev, street: text}))}
                />
                <View style={styles.formInputRow}>
                  <TextInput 
                    style={[styles.formInput, {flex: 1, marginRight: 10}]} 
                    placeholder="Apt, Unit, Suite" 
                    placeholderTextColor={theme.textMuted}
                    value={address.unit}
                    onChangeText={(text) => setAddress(prev => ({...prev, unit: text}))}
                  />
                  <TextInput 
                    style={[styles.formInput, {flex: 1.5}]} 
                    placeholder="City" 
                    placeholderTextColor={theme.textMuted}
                    value={address.city}
                    onChangeText={(text) => setAddress(prev => ({...prev, city: text}))}
                  />
                </View>
                <TextInput 
                  style={styles.formInput} 
                  placeholder="Delivery Instructions" 
                  placeholderTextColor={theme.textMuted}
                  value={address.notes}
                  onChangeText={(text) => setAddress(prev => ({...prev, notes: text}))}
                />
              </View>

              <Text style={styles.checkoutSectionTitle}>Payment Info (Mock Card)</Text>
              <View style={styles.formGroup}>
                <TextInput 
                  style={styles.formInput} 
                  placeholder="Card Number" 
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  maxLength={19}
                  value={card.number}
                  onChangeText={handleCardNumChange}
                  onFocus={() => setCardFlipped(false)}
                />
                <TextInput 
                  style={styles.formInput} 
                  placeholder="Cardholder Name" 
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="words"
                  value={card.name}
                  onChangeText={(text) => setCard(prev => ({...prev, name: text}))}
                  onFocus={() => setCardFlipped(false)}
                />
                <View style={styles.formInputRow}>
                  <TextInput 
                    style={[styles.formInput, {flex: 1, marginRight: 10}]} 
                    placeholder="MM/YY" 
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    maxLength={5}
                    value={card.expiry}
                    onChangeText={handleExpiryChange}
                    onFocus={() => setCardFlipped(false)}
                  />
                  <TextInput 
                    style={[styles.formInput, {flex: 1}]} 
                    placeholder="CVV" 
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    maxLength={3}
                    value={card.cvv}
                    onChangeText={(text) => setCard(prev => ({...prev, cvv: text.replace(/\D/g, '')}))}
                    onFocus={() => setCardFlipped(true)}
                    onBlur={() => setCardFlipped(false)}
                  />
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.primaryBtn, {marginTop: 24, marginBottom: 40}]}
                onPress={handlePlaceOrder}
              >
                <Text style={styles.primaryBtnText}>Pay & Place Order (${grandTotal.toFixed(2)})</Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* SCREEN 5: LIVE ORDER TRACKER */}
      {activeScreen === 'tracker' && (
        <View style={styles.screenFlexContainer}>
          {/* Header */}
          <View style={styles.appHeader}>
            <View style={{width: 44}} />
            <Text style={styles.headerTitle}>Order Status</Text>
            <View style={{width: 44}} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.trackerContainer}>
            <View style={styles.trackerStatusBlock}>
              <Text style={styles.trackerTime}>
                {orderStatus === 'arrived' ? 'Delivered' : `${timer} Mins`}
              </Text>
              <Text style={styles.trackerDesc}>
                {orderStatus === 'received' && 'We have received your order!'}
                {orderStatus === 'preparing' && 'Our chef is preparing your piping hot slices...'}
                {orderStatus === 'delivering' && 'Out for delivery! Marco is speeding your way.'}
                {orderStatus === 'arrived' && 'Your hot pizza is at your door. Enjoy! 🍕'}
              </Text>
            </View>

            {/* Timeline Progress Bar */}
            <View style={styles.trackerTimeline}>
              <View style={styles.timelineBackgroundLine} />
              <View 
                style={[
                  styles.timelineProgressLine, 
                  {
                    width: orderStatus === 'received' ? '12.5%' : 
                           orderStatus === 'preparing' ? '50%' : 
                           orderStatus === 'delivering' ? '87.5%' : '100%'
                  }
                ]} 
              />
              
              {/* Step 1: Received */}
              <View style={styles.timelineStep}>
                <View style={[styles.stepBubble, orderStatus !== 'received' ? styles.stepBubbleCompleted : styles.stepBubbleActive]}>
                  <Check size={12} color="#fff" />
                </View>
                <Text style={styles.stepLabel}>Ordered</Text>
              </View>

              {/* Step 2: Prep */}
              <View style={styles.timelineStep}>
                <View style={[
                  styles.stepBubble, 
                  orderStatus === 'received' ? null : 
                  orderStatus === 'preparing' ? styles.stepBubbleActive : styles.stepBubbleCompleted
                ]}>
                  <Flame size={12} color="#fff" fill={orderStatus === 'preparing' ? '#fff' : 'none'} />
                </View>
                <Text style={styles.stepLabel}>Baking</Text>
              </View>

              {/* Step 3: Transit */}
              <View style={styles.timelineStep}>
                <View style={[
                  styles.stepBubble, 
                  (orderStatus === 'received' || orderStatus === 'preparing') ? null : 
                  orderStatus === 'delivering' ? styles.stepBubbleActive : styles.stepBubbleCompleted
                ]}>
                  <Clock size={12} color="#fff" />
                </View>
                <Text style={styles.stepLabel}>Transit</Text>
              </View>

              {/* Step 4: Arrived */}
              <View style={styles.timelineStep}>
                <View style={[styles.stepBubble, orderStatus === 'arrived' ? [styles.stepBubbleCompleted, styles.stepBubbleActive] : null]}>
                  <MapPin size={12} color="#fff" />
                </View>
                <Text style={styles.stepLabel}>Arrived</Text>
              </View>
            </View>

            {/* SVG Vector Map */}
            <View style={styles.mapContainer}>
              <Svg width="100%" height={180} viewBox="0 0 350 200" style={styles.mapSvg}>
                {/* Parks & Green Areas */}
                <Circle cx={60} cy={40} r={20} fill="#0f2619" />
                <Circle cx={280} cy={50} r={24} fill="#0f2619" />
                <Rect x={150} y={110} width={40} height={30} fill="#0f2619" rx={4} />

                {/* Roads Grid */}
                <Path 
                  d="M40 130 L120 130 L120 70 L220 70 L220 150 L310 150" 
                  stroke="#2b2b35" 
                  strokeWidth={12} 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  fill="none" 
                />
                
                {/* Dotted middle line */}
                <Path 
                  d="M40 130 L120 130 L120 70 L220 70 L220 150 L310 150" 
                  stroke="#ffb600" 
                  strokeWidth={1} 
                  strokeDasharray="3 4" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  fill="none" 
                />

                {/* Pizza Store Pin */}
                <Circle cx={40} cy={130} r={6} fill="#ff4d24" />
                <SvgText x={40} y={115} fill="#ffffff" fontSize={9} fontWeight="bold" textAnchor="middle">🍕 Slice & Sizzle</SvgText>

                {/* Customer Pin */}
                <Circle cx={310} cy={150} r={6} fill="#10b981" />
                <SvgText x={310} y={135} fill="#ffffff" fontSize={9} fontWeight="bold" textAnchor="middle">🏠 Your Home</SvgText>

                {/* Scooter Car Icon */}
                <G x={carPos.x} y={carPos.y} rotation={carPos.angle * (180 / Math.PI)}>
                  <Rect x={-6} y={-4} width={12} height={8} fill="#ff4d24" rx={2} />
                  <Rect x={2} y={-3} width={3} height={6} fill="#ffb600" />
                  
                  {/* Pizza box */}
                  <Rect x={-8} y={-5} width={5} height={10} fill="#ffffff" stroke="#000" strokeWidth={0.5} rx={1} />
                  <SvgText x={-7} y={2.5} fontSize={7}>🍕</SvgText>
                </G>
              </Svg>
            </View>

            {/* Driver Card */}
            <View style={styles.driverCard}>
              <View style={styles.driverAvatar}>
                <Text style={styles.driverAvatarText}>M</Text>
              </View>
              <View style={styles.driverDetails}>
                <Text style={styles.driverName}>Marco (Driver)</Text>
                <Text style={styles.driverSubtext}>
                  {orderStatus === 'arrived' ? 'Delivered successfully' : 'Delivering via Electric Scooter'}
                </Text>
              </View>
              <View style={styles.driverActions}>
                <TouchableOpacity style={styles.driverActionBtn} onPress={() => showToast('Calling Marco... (Mock)')}>
                  <Phone size={14} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.driverActionBtn} onPress={() => showToast('Messaging Marco... (Mock)')}>
                  <MessageSquare size={14} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>

            {orderStatus === 'arrived' && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={handleResetOrder}>
                <RotateCcw size={16} color="#fff" style={{marginRight: 6}} />
                <Text style={styles.secondaryBtnText}>Order Another Pizza</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}

      {/* CUSTOMIZER MODAL OVERLAY */}
      {customizingItem && (
        <Modal
          animationType="slide"
          transparent={true}
          visible={!!customizingItem}
          onRequestClose={() => setCustomizingItem(null)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity 
              activeOpacity={1} 
              style={styles.modalDismiss} 
              onPress={() => setCustomizingItem(null)} 
            />
            
            <View style={styles.modalSheet}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Customize {customizingItem.name}</Text>
                  <Text style={styles.modalSubtitle}>Configure your size, crust, and toppings</Text>
                </View>
                <TouchableOpacity 
                  style={styles.modalCloseBtn}
                  onPress={() => setCustomizingItem(null)}
                >
                  <Plus size={20} color="#fff" style={{transform: [{rotate: '45deg'}]}} />
                </TouchableOpacity>
              </View>

              {/* Modal Body */}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.customizerBody}>
                {/* 1. Size Selection */}
                <Text style={styles.customSectionTitle}>Select Size</Text>
                <View style={styles.sizeSelectorGrid}>
                  {SIZES.map(s => (
                    <TouchableOpacity 
                      key={s.id}
                      style={[styles.sizeBox, customSize === s.id && styles.sizeBoxActive]}
                      onPress={() => setCustomSize(s.id)}
                    >
                      <Text style={styles.sizeText}>{s.name.split(' ')[0]}</Text>
                      <Text style={styles.sizeSubtext}>{s.name.split(' ')[1]}</Text>
                      <Text style={[styles.sizePriceText, {color: theme.accent}]}>{s.priceText}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* 2. Crust Selection */}
                <Text style={styles.customSectionTitle}>Select Crust</Text>
                <View style={styles.crustList}>
                  {CRUSTS.map(c => (
                    <TouchableOpacity 
                      key={c.id}
                      style={[styles.crustRow, customCrust === c.id && styles.crustRowActive]}
                      onPress={() => setCustomCrust(c.id)}
                    >
                      <View style={styles.crustInfo}>
                        <Text style={styles.crustName}>{c.name}</Text>
                        {c.price > 0 ? <Text style={styles.crustPrice}>+${c.price.toFixed(2)}</Text> : null}
                      </View>
                      <View style={[styles.radioDot, customCrust === c.id && styles.radioDotActive]} />
                    </TouchableOpacity>
                  ))}
                </View>

                {/* 3. Extra Toppings */}
                <View style={styles.toppingsHeader}>
                  <Text style={styles.customSectionTitle}>Add Extra Toppings</Text>
                  <Text style={styles.toppingsPriceLabel}>+$1.00 to +$1.75 each</Text>
                </View>
                <View style={styles.toppingsGrid}>
                  {TOPPINGS.map(top => {
                    const isSelected = customToppings.includes(top.id);
                    return (
                      <TouchableOpacity 
                        key={top.id}
                        style={[styles.toppingCard, isSelected && styles.toppingCardActive]}
                        onPress={() => toggleTopping(top.id)}
                      >
                        <View>
                          <Text style={styles.toppingName}>{top.name}</Text>
                          <Text style={styles.toppingPrice}>+${top.price.toFixed(2)}</Text>
                        </View>
                        <View style={[styles.checkbox, isSelected && styles.checkboxActive]}>
                          {isSelected && <Check size={10} color="#fff" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Customizer Footer */}
              <View style={styles.customizerFooter}>
                <View>
                  <Text style={styles.customizerTotalLabel}>Subtotal</Text>
                  <Text style={styles.customizerTotalVal}>
                    ${calculateItemPrice(customizingItem, customSize, customCrust, customToppings).toFixed(2)}
                  </Text>
                </View>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveCustomization}>
                  <Text style={styles.primaryBtnText}>Add to Cart</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.bgDeep
  },
  screenFlexContainer: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: theme.bgDeep
  },
  toastContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: theme.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    zIndex: 10000,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8
  },
  toastText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  },
  
  // SPLASH SCREEN
  splashContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: theme.bgDeep
  },
  splashBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    width: '100%',
    height: '100%'
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(8, 8, 10, 0.85)'
  },
  splashContent: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 60
  },
  splashLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16
  },
  splashLogoText: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    marginLeft: 8,
    letterSpacing: 1
  },
  splashTagline: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 40,
    marginBottom: 16
  },
  splashDesc: {
    color: theme.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 32
  },
  splashBtn: {
    flexDirection: 'row',
    backgroundColor: theme.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8
  },
  splashBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginRight: 6
  },

  // MENU SCREEN
  appHeader: {
    flexDirection: 'row',
    height: 60,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.border
  },
  headerLogo: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  headerLogoText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginLeft: 6
  },
  cartHeaderBtn: {
    position: 'relative',
    padding: 8
  },
  cartBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: theme.primary,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700'
  },
  menuScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40
  },
  welcomeBlock: {
    marginBottom: 20
  },
  welcomeSubtitle: {
    color: theme.textSecondary,
    fontSize: 16,
    fontWeight: '500'
  },
  welcomeTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 2
  },
  searchBar: {
    flexDirection: 'row',
    backgroundColor: theme.bgCard,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: 20
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
    marginLeft: 10
  },
  categoriesScroll: {
    marginBottom: 24,
    height: 40
  },
  categoryPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: theme.bgCard,
    marginRight: 10,
    borderWidth: 1,
    borderColor: theme.border
  },
  categoryPillActive: {
    backgroundColor: theme.primary,
    borderColor: theme.primary
  },
  categoryText: {
    color: theme.textSecondary,
    fontSize: 13,
    fontWeight: '600'
  },
  categoryTextActive: {
    color: '#fff'
  },
  listHeader: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  menuCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    backgroundColor: theme.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8
  },
  cardImage: {
    width: '100%',
    height: 120
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: theme.bgInput,
    justifyContent: 'center',
    alignItems: 'center'
  },
  cardDetails: {
    padding: 12
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 182, 0, 0.1)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6
  },
  ratingText: {
    color: theme.accent,
    fontSize: 9,
    fontWeight: '700',
    marginLeft: 3
  },
  cardName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4
  },
  cardDesc: {
    color: theme.textMuted,
    fontSize: 10,
    lineHeight: 14,
    height: 28,
    marginBottom: 10
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  cardPrice: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800'
  },
  addBtnCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.primary,
    justifyContent: 'center',
    alignItems: 'center'
  },
  emptyGridText: {
    color: theme.textMuted,
    fontSize: 13,
    width: '100%',
    textAlign: 'center',
    marginTop: 20
  },

  // BOTTOM NAVIGATION
  bottomNav: {
    flexDirection: 'row',
    height: 64,
    backgroundColor: theme.bgCard,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: Platform.OS === 'ios' ? 12 : 0
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  navText: {
    fontSize: 9,
    fontWeight: '600',
    color: theme.textSecondary,
    marginTop: 4
  },

  // COMMON HEADER FOR INNER SCREENS
  backBtn: {
    padding: 8
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700'
  },

  // CART SCREEN
  cartEmptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40
  },
  cartEmptyTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8
  },
  cartEmptyText: {
    color: theme.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24
  },
  cartContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40
  },
  cartList: {
    marginBottom: 24
  },
  cartItemRow: {
    flexDirection: 'row',
    backgroundColor: theme.bgCard,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  cartItemDetails: {
    flex: 1,
    marginRight: 12
  },
  cartItemName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
  },
  cartItemSpecs: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 4
  },
  cartItemPrice: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6
  },
  qtyCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bgInput,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  qtyBtn: {
    width: 22,
    height: 22,
    justifyContent: 'center',
    alignItems: 'center'
  },
  qtyVal: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 10
  },
  promoSection: {
    flexDirection: 'row',
    height: 52,
    backgroundColor: theme.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 8
  },
  promoInput: {
    flex: 1,
    color: '#fff',
    fontSize: 13
  },
  promoApplyBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: theme.bgInput
  },
  promoApplyBtnActive: {
    backgroundColor: theme.primary
  },
  promoApplyBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700'
  },
  promoFeedbackText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    marginBottom: 20
  },
  summaryBlock: {
    backgroundColor: theme.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  summaryLabel: {
    color: theme.textSecondary,
    fontSize: 13
  },
  summaryVal: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600'
  },
  summaryTotalRow: {
    borderTopWidth: 1,
    borderTopColor: theme.border,
    paddingTop: 12,
    marginTop: 6,
    marginBottom: 0
  },
  summaryTotalLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
  },
  summaryTotalVal: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800'
  },
  primaryBtn: {
    backgroundColor: theme.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
  },

  // CHECKOUT SCREEN
  checkoutContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40
  },
  cardContainer: {
    height: 190,
    width: '100%',
    marginBottom: 24,
    position: 'relative'
  },
  creditCard: {
    width: '100%',
    height: 190,
    borderRadius: 20,
    backgroundColor: '#1b2234',
    padding: 20,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)'
  },
  creditCardBack: {
    backgroundColor: '#161a26',
    justifyContent: 'flex-start',
    padding: 0
  },
  cardFrontHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  cardLogo: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1
  },
  cardChip: {
    width: 32,
    height: 24,
    borderRadius: 4,
    backgroundColor: '#ffb600',
    opacity: 0.8
  },
  cardNumberText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 2,
    marginVertical: 4
  },
  cardInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  cardLabel: {
    color: theme.textMuted,
    fontSize: 9,
    textTransform: 'uppercase',
    marginBottom: 2
  },
  cardValText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700'
  },
  cardMagneticStrip: {
    height: 40,
    backgroundColor: '#000',
    width: '100%',
    marginTop: 20
  },
  cardSignatureArea: {
    height: 36,
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 12
  },
  cardCvvText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
    fontStyle: 'italic'
  },
  cardBackTerms: {
    color: theme.textMuted,
    fontSize: 8,
    textAlign: 'center',
    marginTop: 24,
    paddingHorizontal: 20
  },
  checkoutSectionTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12
  },
  formGroup: {
    marginBottom: 20
  },
  formInput: {
    height: 50,
    backgroundColor: theme.bgCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
    color: '#fff',
    paddingHorizontal: 16,
    fontSize: 13,
    marginBottom: 10
  },
  formInputRow: {
    flexDirection: 'row',
    marginBottom: 10
  },

  // LIVE ORDER TRACKER
  trackerContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40
  },
  trackerStatusBlock: {
    backgroundColor: theme.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24
  },
  trackerTime: {
    color: theme.primary,
    fontSize: 32,
    fontWeight: '800'
  },
  trackerDesc: {
    color: theme.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20
  },
  trackerTimeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    position: 'relative',
    height: 60,
    marginBottom: 24
  },
  timelineBackgroundLine: {
    position: 'absolute',
    top: 14,
    left: 20,
    right: 20,
    height: 4,
    backgroundColor: theme.bgInput,
    borderRadius: 2
  },
  timelineProgressLine: {
    position: 'absolute',
    top: 14,
    left: 20,
    height: 4,
    backgroundColor: theme.primary,
    borderRadius: 2
  },
  timelineStep: {
    alignItems: 'center',
    width: 60
  },
  stepBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.bgInput,
    borderWidth: 2,
    borderColor: theme.bgInput,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2
  },
  stepBubbleActive: {
    backgroundColor: theme.primary,
    borderColor: theme.primary
  },
  stepBubbleCompleted: {
    backgroundColor: theme.green,
    borderColor: theme.green
  },
  stepLabel: {
    color: theme.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 8
  },
  mapContainer: {
    height: 180,
    backgroundColor: '#0c0c0f',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    overflow: 'hidden',
    marginBottom: 20
  },
  mapSvg: {
    width: '100%',
    height: '100%'
  },
  driverCard: {
    flexDirection: 'row',
    backgroundColor: theme.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    alignItems: 'center'
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.primary,
    justifyContent: 'center',
    alignItems: 'center'
  },
  driverAvatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700'
  },
  driverDetails: {
    flex: 1,
    marginLeft: 12
  },
  driverName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700'
  },
  driverSubtext: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 2
  },
  driverActions: {
    flexDirection: 'row'
  },
  driverActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.bgInput,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8
  },
  secondaryBtn: {
    flexDirection: 'row',
    backgroundColor: theme.bgCard,
    borderWidth: 1,
    borderColor: theme.border,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20
  },
  secondaryBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700'
  },

  // CUSTOMIZER MODAL SHEET
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end'
  },
  modalDismiss: {
    flex: 1
  },
  modalSheet: {
    maxHeight: '85%',
    backgroundColor: theme.bgDeep,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: theme.border
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.border
  },
  modalTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700'
  },
  modalSubtitle: {
    color: theme.textMuted,
    fontSize: 11,
    marginTop: 2
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border
  },
  customizerBody: {
    padding: 20
  },
  customSectionTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12
  },
  sizeSelectorGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  sizeBox: {
    width: (SCREEN_WIDTH - 60) / 3,
    backgroundColor: theme.bgCard,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center'
  },
  sizeBoxActive: {
    borderColor: theme.primary,
    backgroundColor: 'rgba(255, 77, 36, 0.05)'
  },
  sizeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700'
  },
  sizeSubtext: {
    color: theme.textSecondary,
    fontSize: 10,
    marginVertical: 4
  },
  sizePriceText: {
    fontSize: 11,
    fontWeight: '600'
  },
  crustList: {
    marginBottom: 20
  },
  crustRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.bgCard,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.border
  },
  crustRowActive: {
    borderColor: theme.primary,
    backgroundColor: 'rgba(255, 77, 36, 0.02)'
  },
  crustInfo: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  crustName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600'
  },
  crustPrice: {
    color: theme.accent,
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6
  },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.textMuted
  },
  radioDotActive: {
    borderColor: theme.primary,
    backgroundColor: theme.primary
  },
  toppingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12
  },
  toppingsPriceLabel: {
    color: theme.textMuted,
    fontSize: 11
  },
  toppingsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  toppingCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.bgCard,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: theme.border
  },
  toppingCardActive: {
    borderColor: theme.primary,
    backgroundColor: 'rgba(255, 77, 36, 0.02)'
  },
  toppingName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600'
  },
  toppingPrice: {
    color: theme.textSecondary,
    fontSize: 10,
    marginTop: 2
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: theme.textMuted,
    justifyContent: 'center',
    alignItems: 'center'
  },
  checkboxActive: {
    borderColor: theme.primary,
    backgroundColor: theme.primary
  },
  customizerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: theme.bgCard,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingBottom: Platform.OS === 'ios' ? 24 : 20
  },
  customizerTotalLabel: {
    color: theme.textSecondary,
    fontSize: 12
  },
  customizerTotalVal: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4
  }
});
