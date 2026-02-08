import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { AppearanceProvider } from './contexts/AppearanceContext';
import { AuthPage } from './components/AuthPage';
import { Messenger } from './components/Messenger';


function AppContent() {
  const { user } = useAuth();
  
  if (!user) {
    return <AuthPage />;
  }
  
  return <Messenger />;
}

export function App() {
  return (
    
    <ThemeProvider>
      <LanguageProvider>
        <AppearanceProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </AppearanceProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
