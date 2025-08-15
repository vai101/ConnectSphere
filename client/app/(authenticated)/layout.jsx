// app/(authenticated)/layout.jsx
import Navbar from '../components/Navbar'; 

export default function AuthenticatedLayout({ children }) {
  return (
    <div className="bg-gray-100 min-h-screen">
      <Navbar />
      <div className="flex pt-16">
        <aside className="w-64 hidden md:block bg-white p-4">
         
          <h2 className="font-bold">Sidebar</h2>
        </aside>
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}