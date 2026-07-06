/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ChefHat, X, Mail, Lock, User, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { auth, db } from "../lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  signOut,
  sendEmailVerification
} from "firebase/auth";

interface AuthScreenProps {
  onClose: () => void;
  onSuccess: (username: string, initialSettings?: any) => void;
}

export default function AuthScreen({ onClose, onSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dietary, setDietary] = useState("None");
  const [skillLevel, setSkillLevel] = useState("Beginner");
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [verificationSentEmail, setVerificationSentEmail] = useState<string | null>(null);

  // Google OAuth flow states
  const [showGoogleChooser, setShowGoogleChooser] = useState(false);
  const [isCustomGoogleInput, setIsCustomGoogleInput] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");

  const loadingQuotes = [
    "Verifying secure credentials...",
    "Syncing with your customized food library...",
    "Heating up the kitchen pans...",
    "Welcome to P18 AI Cooking Studio!"
  ];

  const handleGoogleAccountSelect = async (name?: string, selectedEmail?: string) => {
    setIsLoading(true);
    setLoadingStep(0);
    setShowGoogleChooser(false);

    // Dynamic quotes for Google authentication
    const googleLoadingQuotes = [
      "Establishing connection to Google Accounts...",
      "Exchanging security tokens with Google OAuth...",
      "Syncing profile & tasting preferences...",
      "Welcome to P18 AI Cooking Studio!"
    ];

    const interval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev >= googleLoadingQuotes.length - 1) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 900);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const username = user.displayName || user.email?.split("@")[0] || "chef_user";

      // Create user's Firestore doc if it doesn't exist
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          email: user.email || "",
          displayName: username,
          plan: "free",
          searches_today: 0,
          published_count: 0,
          last_search_date: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        });
      }

      clearInterval(interval);
      setIsLoading(false);
      onSuccess(username, {
        dietary: "None",
        skillLevel: "Beginner",
        maxTime: "Any",
        cravings: "Anything"
      });
    } catch (err: any) {
      clearInterval(interval);
      setIsLoading(false);
      console.error("Google Sign-In Error:", err);
      let friendlyMessage = err.message || "Google Sign-In failed.";
      if (err.code === "auth/popup-closed-by-user") {
        friendlyMessage = "Google Sign-In popup was closed before completion.";
      } else if (err.code === "auth/popup-blocked") {
        friendlyMessage = "Google Sign-In popup was blocked by your browser.";
      }
      setErrorMsg(friendlyMessage);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!usernameOrEmail || !password || (!isLogin && !email)) {
      setErrorMsg("Please fill in all fields.");
      return;
    }

    if (!isLogin && password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    setLoadingStep(0);

    const interval = setInterval(() => {
      setLoadingStep((prev) => {
        if (prev >= loadingQuotes.length - 1) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 1000);

    try {
      if (isLogin) {
        // Sign in using email & password
        // If they typed a username instead of email, convert it to a fallback email domain to remain compatible with their login inputs
        let emailToUse = usernameOrEmail;
        if (!usernameOrEmail.includes("@")) {
          emailToUse = `${usernameOrEmail.toLowerCase()}@p18chef.com`;
        }

        const userCredential = await signInWithEmailAndPassword(auth, emailToUse, password);
        const user = userCredential.user;
        const displayName = user.displayName || user.email?.split("@")[0] || "chef_user";

        // Check if the user has verified their email address
        if (!user.emailVerified) {
          // Sign out immediately so they don't gain unauthorized session access
          await signOut(auth);
          clearInterval(interval);
          setIsLoading(false);
          setVerificationSentEmail(user.email);
          setErrorMsg("Please verify your email address before logging in. We have sent a verification link to your inbox.");
          return;
        }

        clearInterval(interval);
        setIsLoading(false);
        onSuccess(displayName, {
          dietary: "None",
          skillLevel: "Beginner",
          maxTime: "Any",
          cravings: "Anything"
        });
      } else {
        // Register using email & password
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Set the display name to the requested username
        await updateProfile(user, { displayName: usernameOrEmail });

        // Create the user's Firestore doc immediately
        const userRef = doc(db, "users", user.uid);
        await setDoc(userRef, {
          email: user.email || "",
          displayName: usernameOrEmail,
          plan: "free",
          searches_today: 0,
          published_count: 0,
          last_search_date: new Date().toISOString().split('T')[0],
          createdAt: new Date().toISOString()
        });

        // Send verification email
        await sendEmailVerification(user);

        // Sign out immediately so they aren't auto-logged-in
        await signOut(auth);

        clearInterval(interval);
        setIsLoading(false);

        // Show the verification email sent screen
        setVerificationSentEmail(email);
      }
    } catch (err: any) {
      clearInterval(interval);
      setIsLoading(false);
      console.error("Auth error:", err);
      
      const errorCode = err.code || "";
      const errorMessage = err.message || "";
      const errorStr = (errorCode + " " + errorMessage).toLowerCase();
      
      let friendlyMessage = errorMessage;
      if (errorCode === "auth/user-not-found" || errorCode === "auth/wrong-password" || errorCode === "auth/invalid-credential" || errorStr.includes("user-not-found") || errorStr.includes("wrong-password") || errorStr.includes("invalid-credential")) {
        friendlyMessage = "Incorrect email/username or password. Please try again.";
      } else if (errorCode === "auth/email-already-in-use" || errorStr.includes("email-already-in-use") || errorStr.includes("already-in-use")) {
        friendlyMessage = "This email address is already in use by another account.";
      } else if (errorCode === "auth/weak-password" || errorStr.includes("weak-password")) {
        friendlyMessage = "The password is too weak. Please choose a stronger password (at least 6 characters).";
      } else if (errorCode === "auth/invalid-email" || errorStr.includes("invalid-email")) {
        friendlyMessage = "Please enter a valid email address.";
      }
      setErrorMsg(friendlyMessage);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf6f0] flex flex-col lg:flex-row font-sans selection:bg-[#c85a3c]/10 selection:text-[#c85a3c]">
      
      {/* Left Column: Inspiring Chef Experience Visual panel */}
      <div className="lg:w-1/2 bg-[#4d3d37] text-white p-8 md:p-16 flex flex-col justify-between relative overflow-hidden min-h-[340px] lg:min-h-screen">
        {/* Background Image Overlay with dramatic gradient */}
        <div 
          className="absolute inset-0 bg-cover bg-center mix-blend-overlay opacity-30"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=1200&auto=format&fit=crop")' }}
        ></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#3a2e29] via-[#4d3d37]/80 to-transparent"></div>

        {/* Brand Header */}
        <div className="relative z-10 flex items-center space-x-3 cursor-pointer" onClick={onClose}>
          <div className="bg-[#c85a3c] text-white p-2.5 rounded-2xl flex items-center justify-center shadow-lg">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <span className="font-black text-xl tracking-tight flex items-center">
              P18 <span className="text-[#c85a3c] ml-1">Chef</span>
            </span>
            <p className="text-[9px] uppercase font-bold tracking-widest text-[#7a8a72]">AI Cooking Studio</p>
          </div>
        </div>

        {/* Global Recipes Showcase content */}
        <div className="relative z-10 my-auto py-12 max-w-lg space-y-6">
          <span className="bg-[#c85a3c]/20 text-[#ebdcd0] border border-[#c85a3c]/30 text-[10px] font-black tracking-widest uppercase py-1.5 px-3 rounded-full">
            🌍 Global Culinary Passport
          </span>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight leading-tight">
            Unlock native recipes from <span className="text-[#c85a3c]">every country</span>.
          </h2>
          <p className="text-sm text-stone-200 leading-relaxed">
            From sizzling Nigerian Jollof Rice, rich Egusi Soup, and native Meat Pies to savory Mexican Tacos, Indian Butter Chicken, Japanese Sushi, and traditional French pastries.
          </p>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-start space-x-3 text-xs">
              <span className="bg-[#7a8a72] text-white p-1 rounded-full mt-0.5">✓</span>
              <div>
                <p className="font-extrabold text-stone-100">Intelligent Ingredient Matching</p>
                <p className="text-stone-300">Enter what you have at home; Chef P18 builds perfect international dishes instantly.</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 text-xs">
              <span className="bg-[#7a8a72] text-white p-1 rounded-full mt-0.5">✓</span>
              <div>
                <p className="font-extrabold text-stone-100">Multi-Cultural Cravings Engine</p>
                <p className="text-stone-300">Set your taste profile to any country in the world for native-approved family meals.</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 text-xs">
              <span className="bg-[#7a8a72] text-white p-1 rounded-full mt-0.5">✓</span>
              <div>
                <p className="font-extrabold text-stone-100">Step-by-Step Cooking Guidance</p>
                <p className="text-stone-300">Includes real-time substitution tips and an auto-sorted grocery list for missing items.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-[10px] text-stone-400 uppercase tracking-widest font-bold">
          © 2026 P18 AI Cooking Studio. Redefining modern sustainability.
        </div>
      </div>

      {/* Right Column: Interactive Login/Register Form panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 md:p-12 lg:p-16 relative">
        
        {/* Absolute Back Button */}
        {!isLoading && (
          <button
            onClick={onClose}
            className="absolute top-6 right-6 px-4 py-2 text-xs font-black text-[#7a6e67] hover:text-[#c85a3c] bg-white rounded-xl border border-[#ebdcd0] shadow-sm transition-all flex items-center space-x-1.5"
          >
            <span>← Back to Landing</span>
          </button>
        )}

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-white rounded-[32px] max-w-md w-full p-8 md:p-10 shadow-xl border border-[#ebdcd0] relative overflow-hidden"
        >
          {/* Accent top line */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#c85a3c]"></div>

          <AnimatePresence mode="wait">
            {isLoading ? (
              /* LOADING STAGE */
              <motion.div
                key="loader"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-12 flex flex-col items-center text-center space-y-6"
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-[#c85a3c]/10 rounded-full blur-xl animate-pulse"></div>
                  <div className="relative bg-[#c85a3c] text-white p-5 rounded-full shadow-lg animate-spin-slow">
                    <ChefHat className="h-10 w-10" />
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-black text-[#4d3d37] tracking-tight">Authenticating...</h3>
                  <div className="h-6 overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={loadingStep}
                        initial={{ y: 15, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -15, opacity: 0 }}
                        className="text-xs text-[#7a8a72] font-semibold tracking-wide uppercase"
                      >
                        {loadingQuotes[loadingStep]}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Minimal bar progress */}
                <div className="w-48 bg-[#f5ebe0] h-1 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: `${((loadingStep + 1) / loadingQuotes.length) * 100}%` }}
                    transition={{ duration: 0.8 }}
                    className="bg-[#c85a3c] h-full rounded-full"
                  ></motion.div>
                </div>
              </motion.div>
            ) : verificationSentEmail ? (
              /* EMAIL VERIFICATION PENDING STAGE */
              <motion.div
                key="verification-pending"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="py-4 text-center space-y-6"
              >
                <div className="relative mx-auto w-16 h-16 bg-[#c85a3c]/10 text-[#c85a3c] rounded-full flex items-center justify-center shadow-inner">
                  <Mail className="h-8 w-8 animate-bounce text-[#c85a3c]" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-black text-[#4d3d37] tracking-tight">Verify Your Email</h3>
                  <p className="text-xs text-[#7a6e67] leading-relaxed">
                    We've sent a verification link to:
                    <span className="block font-black text-[#c85a3c] text-sm mt-1 select-all">{verificationSentEmail}</span>
                  </p>
                  <p className="text-xs text-[#7a8a72] font-black bg-[#7a8a72]/10 py-2.5 px-4 rounded-2xl inline-block mt-2">
                    Check your email & verify, then log in.
                  </p>
                </div>

                <div className="bg-[#faf6f0] p-4.5 rounded-2xl border border-[#ebdcd0] text-left text-[11px] text-[#7a6e67] space-y-1.5">
                  <p className="font-extrabold text-[#4d3d37]">Next steps:</p>
                  <p>1. Open your inbox for <span className="font-semibold text-[#4d3d37]">{verificationSentEmail}</span>.</p>
                  <p>2. Click the verification link in the email.</p>
                  <p>3. Once verified, click the button below to sign in.</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setVerificationSentEmail(null);
                    setIsLogin(true);
                    setErrorMsg("");
                  }}
                  className="w-full bg-[#c85a3c] hover:bg-[#b04a2f] text-white py-3.5 rounded-2xl font-black text-xs shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Go to Login</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            ) : showGoogleChooser ? (
              /* GOOGLE ACCOUNT CHOOSER STAGE */
              <motion.div
                key="google-chooser"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Google Brand Header */}
                <div className="text-center space-y-2">
                  <div className="flex justify-center items-center space-x-1.5 mb-1">
                    <svg className="h-6 w-6" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    <span className="font-bold text-stone-600 tracking-tight text-lg">Google</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#4d3d37] tracking-tight">Choose an account</h3>
                  <p className="text-xs text-[#7a6e67]">to continue to <span className="font-bold text-[#c85a3c]">P18 Cooking Studio</span></p>
                </div>

                {/* Accounts list */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {/* Default User Account */}
                  <button
                    type="button"
                    onClick={() => handleGoogleAccountSelect("Pascal Uba", "pascaluba154@gmail.com")}
                    className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-[#faf6f0] hover:bg-[#f5ebe0]/60 border border-[#ebdcd0] text-left transition-all"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="h-9 w-9 rounded-full bg-[#c85a3c] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                        PU
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#4d3d37]">Pascal Uba</p>
                        <p className="text-[10px] text-[#7a6e67]">pascaluba154@gmail.com</p>
                      </div>
                    </div>
                    <div className="text-[10px] bg-[#7a8a72]/15 text-[#5f6e57] px-2.5 py-0.5 rounded-full font-bold">
                      Default
                    </div>
                  </button>

                  {/* Custom Choice Option (Use another account) */}
                  {isCustomGoogleInput ? (
                    <div className="p-3.5 rounded-2xl bg-[#faf6f0] border border-[#ebdcd0] space-y-3">
                      <label className="text-[10px] font-black uppercase text-[#7a6e67] tracking-wide block">Enter Google Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#a49a94]" />
                        <input
                          type="email"
                          placeholder="example@gmail.com"
                          value={customGoogleEmail}
                          onChange={(e) => setCustomGoogleEmail(e.target.value)}
                          className="w-full bg-white border border-[#ebdcd0] rounded-xl py-2.5 pl-11 pr-4 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                          autoFocus
                        />
                      </div>
                      <div className="flex justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => setIsCustomGoogleInput(false)}
                          className="px-3 py-1.5 text-[11px] font-bold text-[#7a6e67] hover:text-[#c85a3c] transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (customGoogleEmail.includes("@")) {
                              const namePart = customGoogleEmail.split("@")[0];
                              handleGoogleAccountSelect(namePart, customGoogleEmail);
                            } else {
                              setErrorMsg("Please enter a valid Google email.");
                            }
                          }}
                          className="bg-[#c85a3c] text-white px-3 py-1.5 rounded-xl text-[11px] font-bold shadow hover:bg-opacity-95"
                        >
                          Continue
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsCustomGoogleInput(true)}
                      className="w-full flex items-center p-3.5 rounded-2xl bg-white hover:bg-[#faf6f0] border border-dashed border-[#ebdcd0] text-left transition-all"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="h-9 w-9 rounded-full bg-stone-100 text-stone-500 border border-[#ebdcd0] flex items-center justify-center font-bold text-sm">
                          +
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#4d3d37]">Use another account</p>
                          <p className="text-[10px] text-[#7a6e67]">Sign in to a different Google account</p>
                        </div>
                      </div>
                    </button>
                  )}
                </div>

                <p className="text-[9px] text-[#7a6e67] leading-relaxed text-center px-4">
                  To continue, Google will share your name, email address, language preference, and profile picture with P18 Cooking Studio.
                </p>

                <button
                  type="button"
                  onClick={() => setShowGoogleChooser(false)}
                  className="w-full bg-stone-100 text-stone-600 py-3 rounded-2xl font-black text-xs hover:bg-stone-200 transition-all flex items-center justify-center"
                >
                  Back to standard sign in
                </button>
              </motion.div>
            ) : (
              /* FORM STAGE */
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Header Info */}
                <div className="text-center space-y-2">
                  <div className="bg-[#c85a3c] text-white p-2.5 rounded-2xl w-fit mx-auto mb-1 flex items-center justify-center shadow">
                    <ChefHat className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-black text-[#4d3d37] tracking-tight">
                    {isLogin ? "Welcome back, Foodie!" : "Join P18 AI Studio"}
                  </h3>
                  <p className="text-xs text-[#7a6e67] leading-relaxed max-w-xs mx-auto">
                    {isLogin
                      ? "Sign in to save recipes, customize your palate preferences, and unlock full chef intelligence."
                      : "Create a free account to automatically organize ingredients and preserve your unique tasting profile."}
                  </p>
                </div>

                {/* Error Message */}
                {errorMsg && (
                  <div className="p-3.5 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200 font-medium space-y-2">
                    <div className="flex items-start space-x-1.5">
                      <span className="mt-0.5">⚠️</span>
                      <span>{errorMsg}</span>
                    </div>
                    {errorMsg.toLowerCase().includes("already in use") && (
                      <div className="pt-1.5 border-t border-red-100 flex items-center justify-between">
                        <span className="text-[11px] text-red-600 font-normal">Already have an account?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsLogin(true);
                            setErrorMsg("");
                          }}
                          className="text-[11px] font-black text-[#c85a3c] hover:underline cursor-pointer"
                        >
                          Sign In Now →
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Auth Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Username or Email */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-[#7a6e67] tracking-wide block">
                      {isLogin ? "Username or Email Address" : "Username"}
                    </label>
                    <div className="relative">
                      {isLogin ? (
                        <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#a49a94]" />
                      ) : (
                        <User className="absolute left-3.5 top-3.5 h-4 w-4 text-[#a49a94]" />
                      )}
                      <input
                        type="text"
                        placeholder={isLogin ? "you@domain.com or chef_pascal" : "e.g. chef_pascal"}
                        value={usernameOrEmail}
                        onChange={(e) => setUsernameOrEmail(e.target.value)}
                        className="w-full bg-[#faf6f0] border border-[#ebdcd0] rounded-2xl py-3 pl-11 pr-4 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#c85a3c] focus:border-[#c85a3c] text-[#4d3d37]"
                        required
                      />
                    </div>
                  </div>

                  {/* Email (only register) */}
                  {!isLogin && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-[#7a6e67] tracking-wide block">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#a49a94]" />
                        <input
                          type="email"
                          placeholder="you@domain.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-[#faf6f0] border border-[#ebdcd0] rounded-2xl py-3 pl-11 pr-4 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#c85a3c] focus:border-[#c85a3c] text-[#4d3d37]"
                          required
                        />
                      </div>
                    </div>
                  )}

                  {/* Password */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-[#7a6e67] tracking-wide block">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#a49a94]" />
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-[#faf6f0] border border-[#ebdcd0] rounded-2xl py-3 pl-11 pr-4 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#c85a3c] focus:border-[#c85a3c] text-[#4d3d37]"
                        required
                      />
                    </div>
                  </div>

                  {/* Preferences presets for registration only */}
                  {!isLogin && (
                    <div className="border-t border-[#f5ebe0] pt-4 mt-2 space-y-3">
                      <span className="text-[10px] font-black uppercase text-[#c85a3c] tracking-widest block">Dietary Presets</span>
                      <div className="grid grid-cols-2 gap-3 text-[11px] font-bold">
                        <div>
                          <label className="text-[#7a6e67] block mb-1">Diet strategy</label>
                          <select
                            value={dietary}
                            onChange={(e) => setDietary(e.target.value)}
                            className="w-full bg-[#faf6f0] border border-[#ebdcd0] rounded-xl py-2 px-2 text-stone-700 font-bold focus:outline-none"
                          >
                            <option value="None">None</option>
                            <option value="Vegetarian">Vegetarian</option>
                            <option value="Vegan">Vegan</option>
                            <option value="Gluten-Free">Gluten-Free</option>
                            <option value="Keto">Keto</option>
                            <option value="Dairy-Free">Dairy-Free</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[#7a6e67] block mb-1">Kitchen skills</label>
                          <select
                            value={skillLevel}
                            onChange={(e) => setSkillLevel(e.target.value)}
                            className="w-full bg-[#faf6f0] border border-[#ebdcd0] rounded-xl py-2 px-2 text-stone-700 font-bold focus:outline-none"
                          >
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Submit button */}
                  <button
                    type="submit"
                    className="w-full bg-[#c85a3c] text-white py-3.5 rounded-2xl font-black text-xs hover:bg-opacity-95 transition-all shadow-md flex items-center justify-center space-x-1.5 mt-2"
                  >
                    <span>{isLogin ? "Sign In To Cooking Studio" : "Create My Palate Account"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                {/* Divider */}
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-[#ebdcd0]/70"></div>
                  <span className="flex-shrink mx-3.5 text-[9px] text-[#7a6e67] font-black uppercase tracking-wider">or</span>
                  <div className="flex-grow border-t border-[#ebdcd0]/70"></div>
                </div>

                {/* Google Sign-In Button */}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setShowGoogleChooser(true);
                  }}
                  className="w-full bg-white border border-[#ebdcd0] text-[#4d3d37] py-3.5 rounded-2xl font-black text-xs hover:bg-[#faf6f0] transition-all shadow-sm flex items-center justify-center space-x-2.5"
                >
                  <svg className="h-4.5 w-4.5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                {/* Account toggle */}
                <div className="text-center pt-1.5 border-t border-[#f5ebe0] mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLogin(!isLogin);
                      setErrorMsg("");
                    }}
                    className="text-xs text-[#7a6e67] hover:text-[#c85a3c] font-black transition-colors"
                  >
                    {isLogin
                      ? "New to P18 Chef? Create an account here"
                      : "Already have an account? Sign in instead"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

    </div>
  );
}
