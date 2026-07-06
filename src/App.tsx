/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  ChefHat, 
  Sparkles, 
  ArrowRight, 
  Flame, 
  MessageSquare, 
  Heart, 
  Clock, 
  X,
  Mail,
  MapPin,
  Info,
  BookOpen
} from "lucide-react";
import HeroSection from "./components/HeroSection";
import Walkthrough from "./components/Walkthrough";
import FeatureGrid from "./components/FeatureGrid";
import LiveDemoCard from "./components/LiveDemoCard";
import PricingSection from "./components/PricingSection";
import AppDashboard from "./components/AppDashboard";
import AuthScreen from "./components/AuthScreen";
import { motion, AnimatePresence } from "motion/react";
import { auth } from "./lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

export default function App() {
  const [activeView, setActiveView] = useState<"landing" | "auth" | "app">("landing");
  const [initialSearch, setInitialSearch] = useState("");
  
  // Multi-user authentication states
  const [currentUser, setCurrentUser] = useState<string | null>(() => {
    return localStorage.getItem("p18_current_user");
  });
  const [authPendingAction, setAuthPendingAction] = useState<{ type: string; payload?: any } | null>(null);

  // Monitor Firebase Auth state change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        if (user.emailVerified) {
          const username = user.displayName || user.email?.split("@")[0] || user.uid;
          localStorage.setItem("p18_current_user", username);
          setCurrentUser(username);
        } else {
          // If the email is not verified, sign out immediately and clear local user session
          signOut(auth).catch((err) => console.error("Auto sign out of unverified user failed:", err));
          localStorage.removeItem("p18_current_user");
          setCurrentUser(null);
        }
      } else {
        localStorage.removeItem("p18_current_user");
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Modals for Footer link popups
  const [activeModal, setActiveModal] = useState<"about" | "blog" | "contact" | null>(null);

  const handleLaunchApp = (searchText: string = "") => {
    if (!currentUser) {
      setAuthPendingAction({ type: "launch", payload: searchText });
      setActiveView("auth");
    } else {
      setInitialSearch(searchText);
      setActiveView("app");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
    localStorage.removeItem("p18_current_user");
    setCurrentUser(null);
    setActiveView("landing");
  };

  const handleAuthSuccess = (username: string, initialSettings?: any) => {
    localStorage.setItem("p18_current_user", username);
    setCurrentUser(username);

    if (initialSettings) {
      localStorage.setItem(`p18_settings_${username}`, JSON.stringify(initialSettings));
    }

    if (authPendingAction && authPendingAction.type === "launch") {
      setInitialSearch(authPendingAction.payload || "");
      setActiveView("app");
    } else {
      setActiveView("app");
    }
    setAuthPendingAction(null);
  };

  return (
    <div className="bg-[#faf6f0] text-[#3e3431] font-sans antialiased selection:bg-[#c85a3c]/10 selection:text-[#c85a3c]">
      
      {activeView === "landing" ? (
        /* LANDING PAGE */
        <div className="flex flex-col min-h-screen">
          
          {/* Main Navigation Header */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ebdcd0] py-4 px-4 md:px-8 flex justify-between items-center shadow-sm">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveView("landing")}>
              <div className="bg-[#c85a3c] text-white p-2 rounded-xl flex items-center justify-center shadow-md">
                <ChefHat className="h-6 w-6" />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-[#4d3d37] flex items-center">
                  P18 <span className="text-[#c85a3c] ml-1">Chef</span>
                </span>
                <p className="text-[10px] uppercase font-bold tracking-wider text-[#7a8a72]">AI Cooking Studio</p>
              </div>
            </div>

            {/* Desktop Center Links */}
            <nav className="hidden md:flex space-x-8 text-xs font-bold text-[#7a6e67]">
              <a href="#walkthrough-section" className="hover:text-[#c85a3c] transition-colors">How It Works</a>
              <a href="#features-section" className="hover:text-[#c85a3c] transition-colors">Features</a>
              <a href="#demo-section" className="hover:text-[#c85a3c] transition-colors">Live Preview</a>
              <a href="#pricing-section" className="hover:text-[#c85a3c] transition-colors">Pricing</a>
            </nav>

            {/* CTA action */}
            <div className="flex items-center space-x-3">
              {currentUser ? (
                <>
                  <div className="hidden sm:flex items-center space-x-2 bg-[#f5ebe0]/60 px-3 py-1.5 rounded-xl border border-[#ebdcd0]/40">
                    <div className="h-4 w-4 rounded-full bg-[#c85a3c] text-white flex items-center justify-center text-[9px] font-black uppercase">
                      {currentUser.substring(0, 2)}
                    </div>
                    <span className="text-xs font-black text-[#4d3d37]">{currentUser}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="text-xs font-bold text-[#c85a3c] hover:text-[#b04a2f] transition-colors px-3 py-2"
                  >
                    Sign Out
                  </button>
                  <button 
                    onClick={() => handleLaunchApp("")}
                    className="bg-[#c85a3c] text-white text-xs font-bold py-2.5 px-5 rounded-xl hover:bg-opacity-95 transition-all shadow-md flex items-center space-x-1.5"
                  >
                    <span>My Studio</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { setAuthPendingAction({ type: "generic" }); setActiveView("auth"); }}
                    className="text-xs font-bold text-[#7a6e67] hover:text-[#c85a3c] transition-colors px-3 py-2"
                  >
                    Sign In
                  </button>
                  <button 
                    onClick={() => handleLaunchApp("")}
                    className="bg-[#c85a3c] text-white text-xs font-bold py-2.5 px-5 rounded-xl hover:bg-opacity-95 transition-all shadow-md flex items-center space-x-1.5"
                  >
                    <span>Launch Assistant</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </header>

          {/* Main Content Sections */}
          <main className="flex-1">
            <HeroSection onStartApp={handleLaunchApp} />
            
            {/* Stat bar */}
            <section className="bg-white py-8 border-b border-[#ebdcd0]">
              <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
                <div>
                  <span className="block text-2xl md:text-3xl font-black text-[#c85a3c]">50,000+</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Meals Generated</span>
                </div>
                <div>
                  <span className="block text-2xl md:text-3xl font-black text-[#7a8a72]">12 Tons</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Food Waste Saved</span>
                </div>
                <div>
                  <span className="block text-2xl md:text-3xl font-black text-[#4d3d37]">4.9 / 5</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">User App Rating</span>
                </div>
                <div>
                  <span className="block text-2xl md:text-3xl font-black text-[#5c6e53]">99.8%</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Dietary Accuracy</span>
                </div>
              </div>
            </section>

            <Walkthrough />
            <FeatureGrid />
            <LiveDemoCard />
            <PricingSection onLaunchApp={() => handleLaunchApp("")} />
          </main>

          {/* Warm Footer */}
          <footer className="bg-white border-t border-[#ebdcd0] py-12 px-4 md:px-8 text-xs font-medium text-[#7a6e67]">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <div className="bg-[#c85a3c] text-white p-1.5 rounded-lg">
                    <ChefHat className="h-4 w-4" />
                  </div>
                  <span className="font-extrabold text-base text-[#4d3d37]">P18 Chef</span>
                </div>
                <p className="text-[11px] leading-relaxed max-w-xs">
                  Your smart AI Personal Chef reducing food waste and decision anxiety, turning daily pantry ingredients into culinary adventures.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-[#4d3d37] uppercase tracking-wider mb-3">Product</h4>
                <ul className="space-y-2">
                  <li><a href="#features-section" className="hover:text-[#c85a3c] transition-colors">Feature Grid</a></li>
                  <li><a href="#demo-section" className="hover:text-[#c85a3c] transition-colors">Live Preview</a></li>
                  <li><button onClick={() => setActiveModal("about")} className="hover:text-[#c85a3c] transition-colors">Our Vision</button></li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-[#4d3d37] uppercase tracking-wider mb-3">Resources</h4>
                <ul className="space-y-2">
                  <li><button onClick={() => setActiveModal("blog")} className="hover:text-[#c85a3c] transition-colors">Sustainable Cooking Blog</button></li>
                  <li><button onClick={() => setActiveModal("contact")} className="hover:text-[#c85a3c] transition-colors">Contact Support</button></li>
                  <li><a href="#pricing-section" className="hover:text-[#c85a3c] transition-colors">Enterprise API</a></li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-[#4d3d37] uppercase tracking-wider mb-3">Chef Office</h4>
                <p className="leading-relaxed">
                  P18 Inc.<br />
                  118 Terracotta Avenue<br />
                  Palo Alto, CA 94301
                </p>
              </div>
            </div>

            <div className="max-w-7xl mx-auto border-t border-[#f5ebe0] mt-10 pt-6 text-center text-[10px] uppercase font-bold tracking-wider text-[#a49a94]">
              &copy; 2026 P18 AI Cooking Studio. Proudly designed with Gemini & Antigravity.
            </div>
          </footer>

          {/* Interactive Modals */}
          <AnimatePresence>
            {activeModal && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-[#4d3d37]/45 backdrop-blur-sm flex justify-center items-center p-4"
              >
                <motion.div 
                  initial={{ scale: 0.95 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.95 }}
                  className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative border border-[#ebdcd0]"
                >
                  <button 
                    onClick={() => setActiveModal(null)}
                    className="absolute top-4 right-4 p-1.5 rounded-full bg-[#faf6f0] text-[#7a6e67] hover:text-[#c85a3c] transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  {activeModal === "about" && (
                    <div className="space-y-4">
                      <div className="bg-[#7a8a72]/15 p-3 rounded-full w-fit">
                        <Info className="h-6 w-6 text-[#5c6e53]" />
                      </div>
                      <h3 className="text-lg font-black text-[#4d3d37]">Our Vision: End Food Waste</h3>
                      <p className="text-xs text-[#7a6e67] leading-relaxed">
                        Over 30% of household food is thrown directly into landfills because people don't know what to do with random leftovers or surplus ingredients.
                      </p>
                      <p className="text-xs text-[#7a6e67] leading-relaxed">
                        P18's mission is to empower home cooks with Michelin-star logic in real-time, matching leftover garlic, wilted greens, and spare proteins into stunning meals that feel like a treat, not an obligation.
                      </p>
                    </div>
                  )}

                  {activeModal === "blog" && (
                    <div className="space-y-4">
                      <div className="bg-[#c85a3c]/10 p-3 rounded-full w-fit">
                        <BookOpen className="h-6 w-6 text-[#c85a3c]" />
                      </div>
                      <h3 className="text-lg font-black text-[#4d3d37]">Sustainable Cooking Blog</h3>
                      <div className="space-y-3.5">
                        <div className="border-b border-[#f5ebe0] pb-2 cursor-pointer group">
                          <span className="text-[9px] uppercase font-bold text-[#c85a3c]">July 2026</span>
                          <h4 className="font-bold text-xs text-[#4d3d37] group-hover:text-[#c85a3c]">5 Herbs Sitting In Your Fridge and How to Preserve Them</h4>
                        </div>
                        <div className="border-b border-[#f5ebe0] pb-2 cursor-pointer group">
                          <span className="text-[9px] uppercase font-bold text-[#c85a3c]">June 2026</span>
                          <h4 className="font-bold text-xs text-[#4d3d37] group-hover:text-[#c85a3c]">The Chemistry of Quick Stock reductions</h4>
                        </div>
                        <div className="cursor-pointer group">
                          <span className="text-[9px] uppercase font-bold text-[#c85a3c]">May 2026</span>
                          <h4 className="font-bold text-xs text-[#4d3d37] group-hover:text-[#c85a3c]">Gluten-Free Flour Substitutions that Retain Sauce Body</h4>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeModal === "contact" && (
                    <div className="space-y-4">
                      <div className="bg-[#7a8a72]/15 p-3 rounded-full w-fit">
                        <Mail className="h-6 w-6 text-[#5c6e53]" />
                      </div>
                      <h3 className="text-lg font-black text-[#4d3d37]">Contact P18 Chef</h3>
                      <p className="text-xs text-[#7a6e67] leading-relaxed">
                        Have ideas to train Chef P18 further, or integrations for local grocery platforms? Drop us a line.
                      </p>
                      
                      <form onSubmit={(e) => { e.preventDefault(); alert("Thanks! Message sent to chef dispatch."); setActiveModal(null); }} className="space-y-3 text-xs">
                        <input type="text" placeholder="Your Name" className="w-full p-2.5 bg-[#faf6f0] border border-[#ebdcd0] rounded-xl text-[#4d3d37]" required />
                        <input type="email" placeholder="Email Address" className="w-full p-2.5 bg-[#faf6f0] border border-[#ebdcd0] rounded-xl text-[#4d3d37]" required />
                        <textarea placeholder="How can our chef assist you?" rows={3} className="w-full p-2.5 bg-[#faf6f0] border border-[#ebdcd0] rounded-xl text-[#4d3d37]" required />
                        <button type="submit" className="w-full bg-[#c85a3c] text-white py-2.5 rounded-xl font-bold">Send Message</button>
                      </form>
                    </div>
                  )}

                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      ) : activeView === "auth" ? (
        /* DEDICATED FULL LANDING/LOGIN PAGE */
        <AuthScreen 
          onClose={() => setActiveView("landing")} 
          onSuccess={handleAuthSuccess} 
        />
      ) : (
        /* INTERACTIVE APP WORKSPACE */
        currentUser ? (
          <AppDashboard 
            initialSearchText={initialSearch} 
            onBackToLanding={() => setActiveView("landing")} 
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        ) : (
          <div className="flex flex-col items-center justify-center min-h-screen bg-[#faf6f0]">
            <p className="text-sm font-bold text-[#7a6e67]">Please sign in to access your kitchen workspace.</p>
            <button 
              onClick={() => setActiveView("auth")}
              className="mt-4 bg-[#c85a3c] text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow"
            >
              Sign In
            </button>
          </div>
        )
      )}

    </div>
  );
}
