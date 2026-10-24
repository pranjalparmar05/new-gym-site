import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Classes from './components/Classes';
import Membership from './components/Membership';
import Trainers from './components/Trainers';
import Calculators from './components/Calculators';
import Footer from './components/Footer';
import BookingModal from './components/BookingModal';
import AuthModal from './components/AuthModal';
import PaymentModal from './components/PaymentModal';

export default function App() {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  
  const [selectedBookingItem, setSelectedBookingItem] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [activatedPlans, setActivatedPlans] = useState([]);
  
  const [currentUser, setCurrentUser] = useState(localStorage.getItem('username'));

  // Fetch subscriptions from backend on page load to persist active state across reloads
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (currentUser && token) {
      fetch('http://127.0.0.1:8000/api/subscriptions/', {
        headers: {
          'Authorization': `Token ${token}`
        }
      })
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            const userSubs = data
              .filter((sub) => sub.username === currentUser)
              .map((sub) => sub.plan_name);
            setActivatedPlans(userSubs);
          } else {
            console.error('Expected an array of subscriptions, got:', data);
          }
        })
        .catch((err) => console.error('Error fetching user subscriptions:', err));
    }
  }, [currentUser]);

  const handleOpenBooking = (item) => {
    setSelectedBookingItem(item);
    setIsBookingOpen(true);
  };

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    setIsPaymentOpen(true);
  };

  const handlePaymentSuccess = (plan) => {
    setActivatedPlans((prev) => [...prev, plan.name]);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setCurrentUser(null);
    setActivatedPlans([]);
  };

  return (
    <div className="bg-neutral-950 text-white min-h-screen">
      {/* Navigation */}
      <Navbar 
        username={currentUser} 
        onLogout={handleLogout}
        onOpenAuth={() => setIsAuthOpen(true)} 
      />

      {/* Main Sections */}
      <Hero />
      <Classes onBookClass={handleOpenBooking} />
      <Membership 
        onSelectPlan={handleSelectPlan} 
        onRequireLogin={() => setIsAuthOpen(true)} 
        activatedPlans={activatedPlans}
      />
      <Trainers />
      <Calculators />
      <Footer />

      {/* Booking Modal */}
      <BookingModal 
        isOpen={isBookingOpen} 
        onClose={() => setIsBookingOpen(false)} 
        selectedItem={selectedBookingItem} 
      />

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        plan={selectedPlan}
        onSuccess={handlePaymentSuccess}
      />

      {/* Authentication Modal */}
      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onAuthSuccess={(username) => setCurrentUser(username)}
      />
    </div>
  );
}