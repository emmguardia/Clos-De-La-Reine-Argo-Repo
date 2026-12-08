import { ShoppingCart, Heart, User, Menu, X, ChevronDown, Package } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';
import { useCart } from '../hooks/useCart';
import { useFavorites } from '../hooks/useFavorites';

interface UserData {
  firstName: string;
  lastName: string;
  email?: string;
}

export default function Header() {
  const { items: cartItems, refreshCart } = useCart();
  const { favorites, refreshFavorites } = useFavorites();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Accueil : en-tête transparent posé sur la grande photo, blanc dès qu'on descend
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);
  const overlay = isHome && !scrolled && !isMenuOpen;
  const linkTone = overlay ? 'text-white/90 hover:text-white' : 'text-gray-600 hover:text-gray-900';
  const iconTone = overlay ? 'text-white' : 'text-gray-600';
  const iconHover = overlay ? 'hover:bg-white/15' : 'hover:bg-gray-50';
  const [user, setUser] = useState<UserData | null>(() => {
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) return null;
      const parsed = JSON.parse(userStr);
      if (parsed && typeof parsed === 'object' && parsed.firstName && parsed.lastName) {
        return {
          firstName: String(parsed.firstName).slice(0, 50),
          lastName: String(parsed.lastName).slice(0, 50),
          email: parsed.email ? String(parsed.email).slice(0, 255) : undefined
        };
      }
    } catch {
      localStorage.removeItem('user');
    }
    return null;
  });
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [newOrderBadge, setNewOrderBadge] = useState(() => (localStorage.getItem('newOrderBadge') === '1' ? 1 : 0));

  useEffect(() => {
    const handler = () => setNewOrderBadge(localStorage.getItem('newOrderBadge') === '1' ? 1 : 0);
    window.addEventListener('newOrderBadgeUpdated', handler);
    return () => window.removeEventListener('newOrderBadgeUpdated', handler);
  }, []);

  useEffect(() => {
    const handleCartUpdate = () => refreshCart();
    window.addEventListener('cartUpdated', handleCartUpdate);
    window.addEventListener('cartItemAdded', handleCartUpdate);
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate);
      window.removeEventListener('cartItemAdded', handleCartUpdate);
    };
  }, [refreshCart]);

  useEffect(() => {
    const handleFavoritesUpdate = () => refreshFavorites();
    window.addEventListener('favoritesUpdated', handleFavoritesUpdate);
    return () => window.removeEventListener('favoritesUpdated', handleFavoritesUpdate);
  }, [refreshFavorites]);

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const favoritesCount = favorites.length;

  useEffect(() => {
    const handleStorageChange = () => {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        try {
          const parsed = JSON.parse(userStr);
          if (parsed && typeof parsed === 'object' && parsed.firstName && parsed.lastName) {
            setUser({
              firstName: String(parsed.firstName).slice(0, 50),
              lastName: String(parsed.lastName).slice(0, 50),
              email: parsed.email ? String(parsed.email).slice(0, 255) : undefined
            });
          } else {
            setUser(null);
          }
        } catch {
          setUser(null);
          localStorage.removeItem('user');
        }
      } else {
        setUser(null);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };

    if (isProfileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen]);
  return (
    <header className={`${isHome ? 'fixed inset-x-0' : 'sticky'} top-0 z-50 border-b transition-all duration-300 ${overlay ? 'bg-transparent border-transparent' : 'bg-white/85 backdrop-blur-md border-black/5'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center shrink-0 group cursor-pointer" onClick={() => trackEvent('header_logo_click', { source: 'header' })}>
            {/* blanc sur la bannière de l'accueil, couleur d'origine ailleurs */}
            <img src="/Images/Logo-nom.webp" alt="Le Clos de la Reine" width={633} height={160} className={`h-10 md:h-12 w-auto transition-[filter] duration-300 ${overlay ? 'brightness-0 invert' : ''}`} />
          </Link>
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className={`text-sm ${linkTone} transition-colors duration-200 relative group`}>
              Accueil
              <span className={`absolute bottom-0 left-0 w-0 h-0.5 ${overlay ? 'bg-white' : 'bg-gray-900'} group-hover:w-full transition-all duration-300`}></span>
            </Link>
            <Link to="/boutique" className={`text-sm ${linkTone} transition-colors duration-200 relative group`} onClick={() => trackEvent('nav_click', { link: 'boutique', source: 'header' })}>
              Boutique
              <span className={`absolute bottom-0 left-0 w-0 h-0.5 ${overlay ? 'bg-white' : 'bg-gray-900'} group-hover:w-full transition-all duration-300`}></span>
            </Link>
            <Link to="/contact" className={`text-sm ${linkTone} transition-colors duration-200 relative group`} onClick={() => trackEvent('nav_click', { link: 'contact', source: 'header' })}>
              Contact
              <span className={`absolute bottom-0 left-0 w-0 h-0.5 ${overlay ? 'bg-white' : 'bg-gray-900'} group-hover:w-full transition-all duration-300`}></span>
            </Link>
            <Link to="/faq" className={`text-sm ${linkTone} transition-colors duration-200 relative group`}>
              FAQ
              <span className={`absolute bottom-0 left-0 w-0 h-0.5 ${overlay ? 'bg-white' : 'bg-gray-900'} group-hover:w-full transition-all duration-300`}></span>
            </Link>
            <Link to="/galerie" className={`text-sm ${linkTone} transition-colors duration-200 relative group`}>
              Galerie
              <span className={`absolute bottom-0 left-0 w-0 h-0.5 ${overlay ? 'bg-white' : 'bg-gray-900'} group-hover:w-full transition-all duration-300`}></span>
            </Link>
          </nav>
          <div className="flex items-center space-x-1 sm:space-x-4">
            {/* Favoris — desktop seulement */}
            <Link to="/favoris" className={`relative p-2 ${iconHover} rounded-full transition-all duration-200 transform hover:scale-110 hidden md:flex`} onClick={() => trackEvent('header_favoris_click', { source: 'header' })}>
              <Heart className={`w-5 h-5 ${iconTone}`} />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gray-900 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favoritesCount}
                </span>
              )}
            </Link>
            {/* Profil — desktop seulement */}
            {user ? (
              <div className="relative hidden md:block" ref={profileMenuRef}>
                <button
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className={`flex items-center space-x-2 px-3 py-2 ${iconHover} rounded-2xl transition-all duration-200 relative`}
                >
                  {newOrderBadge > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-gray-900 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                      {newOrderBadge}
                    </span>
                  )}
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#f2dedd] to-[#e5f2eb] flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-700">
                      {user.firstName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className={`text-sm font-light ${overlay ? 'text-white' : 'text-gray-700'}`}>
                    Bonjour {user.firstName.slice(0, 20)}
                  </span>
                  <ChevronDown className={`w-4 h-4 ${iconTone} transition-transform duration-200 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-slideDown">
                    <Link
                      to="/profil"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-200 relative"
                    >
                      <div className="font-medium">Mon profil</div>
                      <div className="text-xs text-gray-500 mt-1 truncate">{user.email?.slice(0, 30) || ''}</div>
                      {newOrderBadge > 0 && (
                        <span className="absolute top-3 right-4 bg-gray-900 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                          {newOrderBadge}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/profil?tab=commandes"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-200 relative"
                    >
                      <div className="font-medium flex items-center gap-2">
                        <Package className="w-4 h-4" />
                        Commandes
                        {newOrderBadge > 0 && (
                          <span className="bg-gray-900 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                            {newOrderBadge}
                          </span>
                        )}
                      </div>
                    </Link>
                    <div className="border-t border-gray-100 my-2"></div>
                    <button
                      onClick={() => {
                        trackEvent('logout', { source: 'header' });
                        fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
                        localStorage.removeItem('isLoggedIn');
                        localStorage.removeItem('user');
                        setIsProfileMenuOpen(false);
                        window.location.reload();
                      }}
                      className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                    >
                      Déconnexion
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/connexion" className={`p-2 ${iconHover} rounded-full transition-all duration-200 transform hover:scale-110 hidden md:flex`}>
                <User className={`w-5 h-5 ${iconTone}`} />
              </Link>
            )}
            {/* Panier — toujours visible */}
            <Link to="/panier" className={`relative p-2 ${iconHover} rounded-full transition-all duration-200 transform hover:scale-110`} onClick={() => trackEvent('header_panier_click', { source: 'header', cart_count: cartCount })}>
              <ShoppingCart className={`w-5 h-5 ${iconTone}`} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gray-900 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
            {/* Hamburger — mobile seulement */}
            <button
              className={`md:hidden p-2 ${iconHover} rounded-full transition-all duration-200`}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {isMenuOpen
                ? <X className="w-5 h-5 text-gray-600" />
                : <Menu className={`w-5 h-5 ${iconTone}`} />
              }
            </button>
          </div>
        </div>
        {isMenuOpen && (
          <div className="md:hidden pb-4 animate-slideDown">
            {/* Navigation principale */}
            <nav className="flex flex-col">
              <Link to="/" className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200 py-2" onClick={() => setIsMenuOpen(false)}>Accueil</Link>
              <Link to="/boutique" className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200 py-2" onClick={() => { setIsMenuOpen(false); trackEvent('nav_click', { link: 'boutique', source: 'header_mobile' }); }}>Boutique</Link>
              <Link to="/contact" className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200 py-2" onClick={() => { setIsMenuOpen(false); trackEvent('nav_click', { link: 'contact', source: 'header_mobile' }); }}>Contact</Link>
              <Link to="/faq" className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200 py-2" onClick={() => setIsMenuOpen(false)}>FAQ</Link>
              <Link to="/galerie" className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200 py-2" onClick={() => setIsMenuOpen(false)}>Galerie</Link>
            </nav>
            {/* Séparateur */}
            <div className="border-t border-gray-100 my-2"></div>
            {/* Favoris */}
            <Link
              to="/favoris"
              className="flex items-center justify-between py-3 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
              onClick={() => { setIsMenuOpen(false); trackEvent('header_favoris_click', { source: 'header_mobile' }); }}
            >
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Favoris
              </div>
              {favoritesCount > 0 && (
                <span className="bg-gray-900 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {favoritesCount}
                </span>
              )}
            </Link>
            {/* Séparateur */}
            <div className="border-t border-gray-100 my-2"></div>
            {/* Profil ou Connexion */}
            {user ? (
              <div>
                <Link
                  to="/profil"
                  className="flex items-center justify-between py-2 mb-1 hover:opacity-70 transition-opacity duration-200"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#f2dedd] to-[#e5f2eb] flex items-center justify-center shrink-0">
                      <span className="text-sm font-medium text-gray-700">{user.firstName.charAt(0).toUpperCase()}</span>
                    </div>
                    <span className="text-sm text-gray-700 font-light">Bonjour {user.firstName.slice(0, 20)}</span>
                  </div>
                  {newOrderBadge > 0 && (
                    <span className="bg-gray-900 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{newOrderBadge}</span>
                  )}
                </Link>
                <Link
                  to="/profil?tab=commandes"
                  className="flex items-center gap-2 py-3 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Package className="w-4 h-4" />
                  Commandes
                  {newOrderBadge > 0 && (
                    <span className="bg-gray-900 text-white text-xs rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">{newOrderBadge}</span>
                  )}
                </Link>
                <button
                  onClick={() => {
                    trackEvent('logout', { source: 'header_mobile' });
                    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
                    localStorage.removeItem('isLoggedIn');
                    localStorage.removeItem('user');
                    setIsMenuOpen(false);
                    window.location.reload();
                  }}
                  className="w-full text-left py-3 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <Link
                to="/connexion"
                className="flex items-center gap-2 py-3 text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
                onClick={() => setIsMenuOpen(false)}
              >
                <User className="w-4 h-4" />
                Connexion
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
