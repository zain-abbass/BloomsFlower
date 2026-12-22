import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <AuthProvider>
      <SiteSettingsProvider>
        <CartProvider>
          <AppRouter />
        </CartProvider>
      </SiteSettingsProvider>
    </AuthProvider>
  );
}
