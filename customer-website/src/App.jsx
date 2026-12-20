import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider } from './context/LanguageProvider';
import { ThemeProvider } from './context/ThemeProvider';
import { AppRoutes, ScrollManager } from './routes/AppRoutes';

export function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <ScrollManager />
            <AppRoutes />
          </BrowserRouter>
        </MotionConfig>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
