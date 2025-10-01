import { Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';

export default function App(){
  return (
    <div className="min-h-full bg-zinc-100">
      <Navbar />
      <Outlet />
    </div>
  );
}
