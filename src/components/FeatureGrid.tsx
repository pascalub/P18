/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { HelpCircle, ShoppingCart, Activity, Sliders, Mic, Sparkles } from "lucide-react";
import { motion } from "motion/react";

export default function FeatureGrid() {
  const features = [
    {
      icon: <HelpCircle className="h-6 w-6 text-[#c85a3c]" />,
      title: "Smart Substitutions",
      desc: "Missing a key ingredient? P18 calculates exact, safe culinary alternatives (like yogurt for sour cream) so you don't have to pause cooking."
    },
    {
      icon: <ShoppingCart className="h-6 w-6 text-[#7a8a72]" />,
      title: "Auto Shopping List",
      desc: "Any ingredients you are missing are auto-added to a shopping list, elegantly sorted by grocery store aisles (Produce, Meat, Dairy) to save time."
    },
    {
      icon: <Activity className="h-6 w-6 text-[#4d3d37]" />,
      title: "Nutrition Breakdown",
      desc: "Track clear bento-style stats for every generated recipe, including precise calories, protein, carbs, healthy fats, and fiber."
    },
    {
      icon: <Sliders className="h-6 w-6 text-[#5c6e53]" />,
      title: "Personalized Taste Profile",
      desc: "Rate and review dishes. P18 remembers your rating weights, building a custom neural map of your taste buds and preferred spices over time."
    },
    {
      icon: <Mic className="h-6 w-6 text-[#c85a3c]" />,
      title: "Voice Input",
      desc: "Stand in your kitchen and talk. Our native speech-to-text lets you list your fridge items hands-free, reading off ingredients aloud."
    }
  ];

  return (
    <section id="features-section" className="py-20 bg-[#faf6f0] border-b border-[#ebdcd0]">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        {/* Section Title */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-4">
          <div className="max-w-xl space-y-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#7a8a72]">Intelligent Features</span>
            <h2 className="text-3xl md:text-4xl font-black text-[#4d3d37] tracking-tight">
              An intelligent chef helper <br />designed for your lifestyle
            </h2>
          </div>
          <p className="text-xs text-[#7a6e67] max-w-sm leading-relaxed font-medium">
            P18 combines elite culinary knowledge bases with real-time generative capabilities to help you cook better, smarter, and faster.
          </p>
        </div>

        {/* Feature Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feat, idx) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-8 rounded-3xl border border-[#ebdcd0] relative hover:-translate-y-1 transition-all duration-300 shadow-sm flex flex-col justify-between"
            >
              <div>
                {/* Icon Container */}
                <div className="bg-[#fcfbf9] border border-[#ebdcd0] p-3 rounded-2xl w-fit shadow-sm mb-6">
                  {feat.icon}
                </div>

                <h3 className="text-base font-extrabold text-[#4d3d37] mb-3">{feat.title}</h3>
                <p className="text-xs text-[#7a6e67] leading-relaxed font-medium">{feat.desc}</p>
              </div>

              {/* Decorative accent */}
              <div className="mt-6 flex justify-end">
                <Sparkles className="h-3 w-3 text-[#ebdcd0]" />
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
