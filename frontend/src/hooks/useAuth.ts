import { useAuthContext } from '../context/AuthContext';
import type { AuthContextType } from '../context/AuthContext';

/**
 * Hook for accessing authentication state and methods
 * 
 * @returns Authentication context with user state and auth methods
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { user, loading, error, signIn, signUp, signOut } = useAuth();
 *   
 *   if (loading) return <div>Loading...</div>;
 *   
 *   if (!user) {
 *     return <button onClick={() => signIn('email@example.com', 'password')}>Sign In</button>;
 *   }
 *   
 *   return (
 *     <div>
 *       <p>Welcome, {user.email}</p>
 *       <button onClick={signOut}>Sign Out</button>
 *     </div>
 *   );
 * }
 * ```
 */
export function useAuth(): AuthContextType {
  return useAuthContext();
}

export default useAuth;
