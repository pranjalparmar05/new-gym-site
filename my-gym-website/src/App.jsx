import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import RotatingShowcase from './components/RotatingShowcase';
import Classes from './components/Classes';
import Membership from './components/Membership';
import Trainers from './components/Trainers';
import Calculators from './components/Calculators';
import Footer from './components/Footer';
import BookingModal from './components/BookingModal';
import AuthModal from './components/AuthModal';
import PaymentModal from './components/PaymentModal';
import InstagramDock from './components/InstagramDock';
import ProfilePage from './components/ProfilePage';
import SearchPage from './components/SearchPage';
import BackgroundSlideshow from './components/BackgroundSlideshow';
import FeedPage from './components/FeedPage';
import AddPostModal from './components/AddPostModal';
import { API_BASE_URL } from './api';

export default function App() {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [resetParams, setResetParams] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('reset_uid');
    const token = params.get('reset_token');
    return uid && token ? { uid, token } : null;
  });
  const [isAuthOpen, setIsAuthOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('reset_uid') && params.get('reset_token'));
  });
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isAddPostOpen, setIsAddPostOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('home');
  const [viewedProfileId, setViewedProfileId] = useState(null);
  const [profileReturnTab, setProfileReturnTab] = useState('search');
  const [selectedBookingItem, setSelectedBookingItem] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [activatedPlans, setActivatedPlans] = useState([]);

  const [currentUser, setCurrentUser] = useState(localStorage.getItem('username'));

  useEffect(() => {
    if (resetParams) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname + window.location.hash
      );
    }
  }, [resetParams]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (currentUser && token) {
      fetch(`${API_BASE_URL}/api/subscriptions/`, {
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

  const handleTabChange = (tab) => {
    if (tab === 'profile') {
      setViewedProfileId(null);
    }
    setActiveTab(tab);
  };

  const handleOpenProfile = (profileId, returnTab = 'search') => {
    setViewedProfileId(profileId);
    setProfileReturnTab(returnTab);
    setActiveTab('profile');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setCurrentUser(null);
    setViewedProfileId(null);
    setActivatedPlans([]);
    setActiveTab('home');
  };

 return (
    <div className="bg-neutral-950 text-white min-h-screen relative pb-28">
      {activeTab === 'home' && <BackgroundSlideshow />}

      {activeTab === 'home' && (
        <div className="relative z-20">
          <Navbar
            username={currentUser}
            onLogout={handleLogout}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        </div>
      )}

      {activeTab === 'home' && (
        <div className="relative z-10">
          <Hero />
          <RotatingShowcase />
          <Classes onBookClass={handleOpenBooking} />
          <Membership
            onSelectPlan={handleSelectPlan}
            onRequireLogin={() => setIsAuthOpen(true)}
            activatedPlans={activatedPlans}
          />
          <Trainers onBookTrainer={handleOpenBooking} />
          <Calculators />
          <Footer />
        </div>
      )}

      {activeTab === 'feed' && <FeedPage currentUser={currentUser} />}

      {activeTab === 'search' && (
        <SearchPage
          onSelectProfile={(profile) => handleOpenProfile(profile.id, 'search')}
        />
      )}

      {activeTab === 'profile' && (
        <ProfilePage
          username={currentUser}
          profileId={viewedProfileId}
          onBack={
            viewedProfileId
              ? () => {
                  setViewedProfileId(null);
                  setActiveTab(profileReturnTab);
                }
              : null
          }
          onSelectProfile={(id) => handleOpenProfile(id, 'profile')}
        />
      )}

      <InstagramDock
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onOpenAddPost={() => {
          if (!currentUser) {
            setIsAuthOpen(true);
          } else {
            setIsAddPostOpen(true);
          }
        }}
      />

      <AddPostModal
        isOpen={isAddPostOpen}
        onClose={() => setIsAddPostOpen(false)}
        onPostCreated={() => setActiveTab('feed')}
      />

      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        selectedItem={selectedBookingItem}
      />

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        plan={selectedPlan}
        onSuccess={handlePaymentSuccess}
      />

      <AuthModal
        key={resetParams ? `${resetParams.uid}:${resetParams.token}` : 'auth-modal'}
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(username) => setCurrentUser(username)}
        initialResetParams={resetParams}
        onClearResetParams={() => setResetParams(null)}
      />
    </div>
  );
}