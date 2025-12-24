import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import ContentRow from '../components/ContentRow';
import SeriesShowcase from '../components/SeriesShowcase';
import Footer from '../components/Footer';
import VideoModal from '../components/VideoModal';
import DetailModal from '../components/DetailModal';
import GlobalChat from '../components/GlobalChat';
import ProfileSelector from '../components/ProfileSelector';
import AuthScreen from '../components/AuthScreen';
import Snowflakes from '../components/Snowflakes';
import { episodes, yugiohSeries } from '../data/mockData';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const [videoModal, setVideoModal] = useState({ isOpen: false, videoId: '', title: '' });
  const [detailModal, setDetailModal] = useState({ isOpen: false, item: null, type: 'series' });
  
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [account, setAccount] = useState(null);
  const [token, setToken] = useState(null);
  
  // Profile state
  const [profiles, setProfiles] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [showProfileSelector, setShowProfileSelector] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check auth on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const savedToken = localStorage.getItem('yugioh_token');
    const savedAccount = localStorage.getItem('yugioh_account');
    const savedProfileId = localStorage.getItem('yugioh_active_profile');

    if (savedToken && savedAccount) {
      try {
        // Verify token
        const response = await fetch(`${API}/auth/me`, {
          headers: { 'Authorization': `Bearer ${savedToken}` }
        });

        if (response.ok) {
          const accountData = JSON.parse(savedAccount);
          setToken(savedToken);
          setAccount(accountData);
          setIsAuthenticated(true);

          // Load profiles
          await loadProfiles(savedToken, savedProfileId);
        } else {
          // Token invalid
          handleLogout();
        }
      } catch (error) {
        console.error('Auth check error:', error);
        handleLogout();
      }
    }
    setLoading(false);
  };

  const loadProfiles = async (authToken, activeProfileId = null) => {
    try {
      const response = await fetch(`${API}/profiles`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });

      if (response.ok) {
        const profilesData = await response.json();
        setProfiles(profilesData);

        // Restore active profile
        if (activeProfileId) {
          const active = profilesData.find(p => p.id === activeProfileId);
          if (active) {
            setActiveProfile(active);
            setShowProfileSelector(false);
            return;
          }
        }
        
        // Show profile selector if no active profile
        setShowProfileSelector(true);
      }
    } catch (error) {
      console.error('Error loading profiles:', error);
    }
  };

  const handleAuthSuccess = async (data) => {
    setToken(data.access_token);
    setAccount(data.user);
    setIsAuthenticated(true);
    await loadProfiles(data.access_token);
  };

  const handleLogout = () => {
    localStorage.removeItem('yugioh_token');
    localStorage.removeItem('yugioh_account');
    localStorage.removeItem('yugioh_active_profile');
    setToken(null);
    setAccount(null);
    setIsAuthenticated(false);
    setProfiles([]);
    setActiveProfile(null);
    setShowProfileSelector(false);
  };

  const handleSelectProfile = (profile) => {
    setActiveProfile(profile);
    localStorage.setItem('yugioh_active_profile', profile.id);
    setShowProfileSelector(false);
  };

  const handleCreateProfile = async (profileData) => {
    try {
      const response = await fetch(`${API}/profiles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profileData.name,
          avatar: profileData.avatar,
          avatar_id: profileData.avatarId
        })
      });

      if (response.ok) {
        const newProfile = await response.json();
        setProfiles([...profiles, newProfile]);
        handleSelectProfile(newProfile);
      }
    } catch (error) {
      console.error('Error creating profile:', error);
    }
  };

  const handleEditProfile = async (profileData) => {
    try {
      const response = await fetch(`${API}/profiles/${profileData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profileData.name,
          avatar: profileData.avatar,
          avatar_id: profileData.avatarId
        })
      });

      if (response.ok) {
        const updatedProfile = await response.json();
        setProfiles(profiles.map(p => p.id === profileData.id ? updatedProfile : p));
        if (activeProfile?.id === profileData.id) {
          setActiveProfile(updatedProfile);
        }
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const handleDeleteProfile = async (profileId) => {
    try {
      const response = await fetch(`${API}/profiles/${profileId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const newProfiles = profiles.filter(p => p.id !== profileId);
        setProfiles(newProfiles);
        
        // If deleted active profile, select first remaining
        if (activeProfile?.id === profileId && newProfiles.length > 0) {
          handleSelectProfile(newProfiles[0]);
        }
      }
    } catch (error) {
      console.error('Error deleting profile:', error);
    }
  };

  const handleSwitchProfile = () => {
    setShowProfileSelector(true);
    setActiveProfile(null);
    localStorage.removeItem('yugioh_active_profile');
  };

  const handleProfileUpdate = async () => {
    if (activeProfile && token) {
      try {
        const response = await fetch(`${API}/profiles/${activeProfile.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const updatedProfile = await response.json();
          setActiveProfile(updatedProfile);
          setProfiles(profiles.map(p => p.id === activeProfile.id ? updatedProfile : p));
        }
      } catch (error) {
        console.error('Error updating profile:', error);
      }
    }
  };

  const handlePlayClick = (item) => {
    let videoId = '';
    let title = '';

    if (item.youtubeId) {
      videoId = item.youtubeId;
      title = `${item.number}. ${item.title}`;
    } else if (item.youtubePlaylist) {
      const seriesEpisodes = episodes[item.id];
      if (seriesEpisodes && seriesEpisodes.length > 0) {
        videoId = seriesEpisodes[0].youtubeId;
        title = `${item.title} - 1. epizód`;
      }
    }

    if (videoId) {
      setVideoModal({ isOpen: true, videoId, title });
      setDetailModal({ isOpen: false, item: null, type: 'series' });
    }
  };

  const handleMoreInfoClick = (item, type = 'series') => {
    setDetailModal({ isOpen: true, item, type });
  };

  const closeVideoModal = () => {
    setVideoModal({ isOpen: false, videoId: '', title: '' });
  };

  const closeDetailModal = () => {
    setDetailModal({ isOpen: false, item: null, type: 'series' });
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a12] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-yellow-400">Betöltés...</p>
        </div>
      </div>
    );
  }

  // Auth screen
  if (!isAuthenticated) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  // Profile selector
  if (showProfileSelector) {
    return (
      <ProfileSelector
        profiles={profiles}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        onEditProfile={handleEditProfile}
        onDeleteProfile={handleDeleteProfile}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a12]">
      <Navbar user={activeProfile} onSwitchProfile={handleSwitchProfile} />
      
      <main>
        <HeroSection
          onPlayClick={handlePlayClick}
          onMoreInfoClick={(item) => handleMoreInfoClick(item, 'series')}
        />

        <div className="relative -mt-24 z-10">
          <ContentRow
            title="Sorozatok"
            items={yugiohSeries}
            onPlayClick={handlePlayClick}
            onMoreInfoClick={(item) => handleMoreInfoClick(item, 'series')}
            type="series"
          />

          <SeriesShowcase
            onPlayClick={handlePlayClick}
            onMoreInfoClick={handleMoreInfoClick}
          />

          <ContentRow
            title="Yu-Gi-Oh! Duel Monsters - Epizódok"
            items={episodes.dm}
            onPlayClick={handlePlayClick}
            onMoreInfoClick={(item) => handleMoreInfoClick(item, 'episode')}
            type="episode"
          />

          <ContentRow
            title="Yu-Gi-Oh! GX - Epizódok"
            items={episodes.gx}
            onPlayClick={handlePlayClick}
            onMoreInfoClick={(item) => handleMoreInfoClick(item, 'episode')}
            type="episode"
          />

          <ContentRow
            title="Yu-Gi-Oh! 5D's - Epizódok"
            items={episodes['5ds']}
            onPlayClick={handlePlayClick}
            onMoreInfoClick={(item) => handleMoreInfoClick(item, 'episode')}
            type="episode"
          />
        </div>
      </main>

      <Footer />

      <GlobalChat 
        user={activeProfile} 
        token={token}
        onUserUpdate={handleProfileUpdate} 
      />

      {videoModal.isOpen && (
        <VideoModal
          videoId={videoModal.videoId}
          title={videoModal.title}
          onClose={closeVideoModal}
        />
      )}

      {detailModal.isOpen && detailModal.item && (
        <DetailModal
          item={detailModal.item}
          type={detailModal.type}
          onClose={closeDetailModal}
          onPlayClick={handlePlayClick}
        />
      )}
    </div>
  );
};

export default HomePage;
