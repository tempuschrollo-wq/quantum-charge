import { GameInterface } from '@/components/GameInterface';
import { SolanaWalletProvider } from '@/components/WalletProvider';
import { SupabaseAuthProvider } from '@/providers/SupabaseAuthProvider';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Leaderboard from '@/pages/leaderboard';
import { ThemeProvider } from '@/providers/ThemeProvider';

function App() {
    return (
        <ThemeProvider>
            <SolanaWalletProvider>
                <SupabaseAuthProvider>
                    <BrowserRouter>
                        <Routes>
                            <Route path='/' element={<GameInterface />} />
                            <Route
                                path='/leaderboard'
                                element={<Leaderboard />}
                            />
                        </Routes>
                    </BrowserRouter>
                    <Toaster />
                </SupabaseAuthProvider>
            </SolanaWalletProvider>
        </ThemeProvider>
    );
}

export default App;
