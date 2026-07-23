import { useSupabaseAuth } from "./hooks/useSupabaseAuth";
import { supabaseConfigured } from "./services/supabase";
import { AuthScreen } from "@/screens/AuthScreen";
import { AuthenticatedApp } from "@/components/AuthenticatedApp";
import { SplashScreen } from "@/screens/SplashScreen";
import { SupabaseSetupNeeded } from "@/components/auth/SupabaseSetupNeeded";
import { ResetPasswordScreen } from "@/screens/ResetPasswordScreen";

export default function App() {
  const auth = useSupabaseAuth();
  if (!supabaseConfigured) return <SupabaseSetupNeeded />;
  if (auth.session === undefined) return <SplashScreen />;
  if (auth.recovering) return <ResetPasswordScreen auth={auth} />;
  if (!auth.user) return <AuthScreen auth={auth} />;
  return <AuthenticatedApp userId={auth.user.id} userEmail={auth.user.email} onSignOut={auth.signOut} auth={auth} />;

}

