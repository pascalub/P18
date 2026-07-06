/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles, ArrowRight, ChefHat, Search, Play } from "lucide-react";
import { motion } from "motion/react";

interface HeroSectionProps {
  onStartApp: (initialSearch: string) => void;
}

export default function HeroSection({ onStartApp }: HeroSectionProps) {
  const [inputText, setInputText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartApp(inputText);
  };

  const handleQuickTry = (ingredients: string) => {
    onStartApp(ingredients);
  };

  return (
    <section id="hero-section" className="relative bg-[#faf6f0] pt-12 pb-20 md:pb-28 overflow-hidden border-b border-[#ebdcd0]">
      {/* Background image overlap */}
      <div className="absolute inset-0 z-0 opacity-15 mix-blend-overlay">
        <img
          src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1600&auto=format&fit=crop"
          alt="Appetizing top-down rustic food table"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left column: Hook and input */}
        <div className="lg:col-span-7 space-y-6 md:space-y-8 text-center lg:text-left">
          
          <div className="inline-flex items-center space-x-2 bg-[#7a8a72]/10 border border-[#7a8a72]/30 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#5c6e53] uppercase tracking-wider shadow-sm animate-pulse">
            <Sparkles className="h-4 w-4 text-[#c85a3c]" />
            <span>P18 AI Chef Assistant is now Live</span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-[#4d3d37] leading-[1.1] tracking-tight">
            Never ask <br />
            <span className="text-[#c85a3c] relative inline-block">
              "what's for dinner?"
              <span className="absolute bottom-1.5 left-0 w-full h-2 bg-[#7a8a72]/20 -z-10 rounded-full"></span>
            </span>{" "}
            again.
          </h1>

          <p className="text-sm md:text-base text-[#7a6e67] max-w-xl mx-auto lg:mx-0 leading-relaxed font-medium">
            P18 acts like a Michelin-star personal chef in your pocket. Tell it what's in your fridge, along with any dietary needs, and instantly get tailored meals, substitution tips, and custom shopping lists.
          </p>

          {/* Search bar mockup */}
          <div className="max-w-lg mx-auto lg:mx-0">
            <form onSubmit={handleSubmit} className="bg-white p-2 rounded-2xl md:rounded-3xl shadow-xl shadow-[#4d3d37]/5 border border-[#ebdcd0] flex flex-col md:flex-row gap-2">
              <div className="flex-1 flex items-center px-3 relative">
                <Search className="h-5 w-5 text-[#a49a94] shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="e.g. chicken, spinach, garlic, 20 minutes"
                  className="w-full bg-transparent text-sm focus:outline-none text-[#4d3d37] placeholder-[#a49a94] py-2 md:py-3 font-medium"
                />
              </div>
              <button
                type="submit"
                className="bg-[#c85a3c] text-white py-3 px-6 rounded-xl md:rounded-2xl font-bold text-sm hover:bg-opacity-95 transition-all shadow-md flex items-center justify-center space-x-1"
              >
                <span>Generate Recipe</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick try options */}
            <div className="mt-3.5 flex flex-wrap gap-2 items-center justify-center lg:justify-start">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#a49a94]">Or try:</span>
              <button
                onClick={() => handleQuickTry("chicken, spinach, garlic, pasta")}
                className="text-xs bg-[#f5ebe0] text-[#7a6e67] px-3 py-1 rounded-full border border-[#ebdcd0] hover:border-[#c85a3c] hover:text-[#c85a3c] transition-all font-semibold"
              >
                🍗 Chicken, Spinach & Garlic
              </button>
              <button
                onClick={() => handleQuickTry("eggs, tomato, mushrooms, keto")}
                className="text-xs bg-[#f5ebe0] text-[#7a6e67] px-3 py-1 rounded-full border border-[#ebdcd0] hover:border-[#c85a3c] hover:text-[#c85a3c] transition-all font-semibold"
              >
                🍳 Morning Mushrooms & Eggs
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center lg:justify-start space-x-6 text-[#7a6e67] pt-2">
            <div className="flex -space-x-2">
              <img className="w-8 h-8 rounded-full border-2 border-white object-cover" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=100&auto=format&fit=crop" alt="User avatar" />
              <img className="w-8 h-8 rounded-full border-2 border-white object-cover" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=100&auto=format&fit=crop" alt="User avatar" />
              <img className="w-8 h-8 rounded-full border-2 border-white object-cover" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=100&auto=format&fit=crop" alt="User avatar" />
            </div>
            <p className="text-xs font-bold tracking-tight">
              <span className="text-[#4d3d37] font-extrabold">50,000+ meals</span> generated this week
            </p>
          </div>

        </div>

        {/* Right column: Beautiful appetizing premium food mockup card */}
        <div className="lg:col-span-5 relative flex justify-center">
          <div className="absolute inset-0 bg-gradient-to-tr from-[#7a8a72]/10 to-transparent rounded-full blur-3xl -z-10 transform scale-110"></div>
          
          <motion.div 
            initial={{ opacity: 0, y: 30, rotate: 1 }}
            animate={{ opacity: 1, y: 0, rotate: -1 }}
            transition={{ duration: 0.8 }}
            className="bg-white p-4 rounded-3xl shadow-2xl shadow-[#4d3d37]/10 border border-[#ebdcd0] max-w-sm relative"
          >
            {/* Top-down premium dish photo */}
            <div className="relative rounded-2xl overflow-hidden aspect-square bg-stone-100 mb-4 shadow-inner">
              <img
                src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=800&auto=format&fit=crop"
                alt="Appetizing warm Mediterranean pasta"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-[#c85a3c] text-white text-[10px] font-black uppercase tracking-widest py-1 px-3 rounded-lg shadow-sm">
                Chef Selection
              </div>
            </div>

            <div className="space-y-2 px-1">
              <div className="flex justify-between items-center">
                <h4 className="text-base font-bold text-[#4d3d37]">Mediterranean Spinach Fusilli</h4>
                <span className="bg-[#f5ebe0] text-[#7a6e67] text-[10px] font-bold py-0.5 px-2.5 rounded-full border border-[#ebdcd0]">
                  🔥 420 kcal
                </span>
              </div>
              <p className="text-xs text-[#7a6e67] leading-relaxed">
                A warm, zesty toss of spinach, garlic, and fresh pasta finished with shaved parmesan and olive oil.
              </p>
              
              <div className="pt-2 border-t border-[#f5ebe0] flex justify-between items-center text-[11px] font-bold text-[#7a6e67]">
                <span className="flex items-center"><ChefHat className="h-4 w-4 mr-1 text-[#7a8a72]" /> 15 Min Cook</span>
                <span className="text-[#c85a3c]">92% Match</span>
              </div>
            </div>

            {/* Float visual indicator badges */}
            <div className="absolute -top-4 -right-4 bg-white px-3 py-2 rounded-2xl border border-[#ebdcd0] shadow-md flex items-center space-x-1.5 animate-bounce-slow">
              <span className="text-xs">🥦</span>
              <span className="text-[10px] font-bold text-[#4d3d37]">Vegan Option</span>
            </div>
            
            <div className="absolute bottom-16 -left-6 bg-white px-3.5 py-2 rounded-2xl border border-[#ebdcd0] shadow-md flex items-center space-x-1.5">
              <span className="text-xs">⏱️</span>
              <span className="text-[10px] font-bold text-[#4d3d37]">12 Ingredients saved</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
