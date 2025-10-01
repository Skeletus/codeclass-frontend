import { create } from 'zustand';

type User = { id:string; email:string; name:string; role:'TEACHER'|'STUDENT' };
type AuthState = {
  user?: User; token?: string;
  setAuth: (u?:User, t?:string)=>void;
  clear: ()=>void;
}
export const useAuth = create<AuthState>((set)=>({
  user: undefined,
  token: localStorage.getItem('token') || undefined,
  setAuth: (user, token) => {
    if (token) localStorage.setItem('token', token);
    set({ user, token });
  },
  clear: () => { localStorage.removeItem('token'); set({ user: undefined, token: undefined }); }
}));
