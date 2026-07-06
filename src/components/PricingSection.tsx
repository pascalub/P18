/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Check, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface PricingSectionProps {
  onLaunchApp: () => void;
}

export default function PricingSection({ onLaunchApp }: PricingSectionProps) {
  return (
    <section id="pricing-section" className="py-20 bg-[#faf6f0] border-b border-[#ebdcd0]">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        {/* Section Title */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#c85a3c]">Pricing Plans</span>
          <h2 className="text-3xl md:text-4xl font-black text-[#4d3d37] tracking-tight">
            Simple, honest pricing
          </h2>
          <p className="text-sm text-[#7a6e67] leading-relaxed">
            Choose the plan that matches your cooking lifestyle. Stop kitchen waste and start eating healthy.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto items-stretch">
          
          {/* Card 1: Free Tier */}
          <motion.div
            initial={{ opacity: 0, x: -15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="bg-white p-8 rounded-3xl border border-[#ebdcd0] flex flex-col justify-between shadow-sm relative hover:border-[#ebdcd0] transition-all duration-300"
          >
            <div>
              <div className="mb-6">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#a49a94]">Sous Chef</span>
                <h3 className="text-2xl font-black text-[#4d3d37] mt-1">Free Tier</h3>
                <p className="text-xs text-[#7a6e67] mt-2">Perfect for home cooks getting started with basic pantry clearance.</p>
              </div>

              <div className="my-6">
                <span className="text-4xl font-black text-[#4d3d37]">$0</span>
                <span className="text-xs text-[#7a6e67] font-semibold"> / free forever</span>
              </div>

              <div className="space-y-3 border-t border-[#f5ebe0] pt-6 mb-8">
                <ul className="space-y-3 text-xs text-[#7a6e67] font-medium">
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                    <span>3 customized meal generations daily</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                    <span>Full recipe, steps & calories breakdown</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                    <span>Smart substitutions lookup</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                    <span>Hands-free voice dictation</span>
                  </li>
                </ul>
              </div>
            </div>

            <button
              onClick={onLaunchApp}
              className="w-full bg-[#f5ebe0] text-[#7a6e67] hover:bg-[#c85a3c] hover:text-white py-3.5 px-6 rounded-2xl font-bold text-xs transition-all shadow-sm text-center"
            >
              Start Cooking Free
            </button>
          </motion.div>

          {/* Card 2: Pro Tier */}
          <motion.div
            initial={{ opacity: 0, x: 15 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="bg-white p-8 rounded-3xl border-2 border-[#c85a3c] flex flex-col justify-between shadow-xl relative hover:scale-[1.01] transition-all duration-300"
          >
            {/* Best Value Ribbon */}
            <div className="absolute -top-4 right-6 bg-[#c85a3c] text-white text-[9px] font-black uppercase tracking-widest py-1 px-3.5 rounded-full shadow">
              Highly Recommended
            </div>

            <div>
              <div className="mb-6">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#c85a3c]">Executive Chef</span>
                <h3 className="text-2xl font-black text-[#4d3d37] mt-1 flex items-center">
                  Pro Chef <Sparkles className="h-4 w-4 text-yellow-400 ml-1.5 animate-pulse" />
                </h3>
                <p className="text-xs text-[#7a6e67] mt-2">For busy families & cooking enthusiasts wanting full-week planning power.</p>
              </div>

              <div className="my-6">
                <span className="text-4xl font-black text-[#4d3d37]">$8</span>
                <span className="text-xs text-[#7a6e67] font-semibold"> / billed monthly</span>
              </div>

              <div className="space-y-3 border-t border-[#f5ebe0] pt-6 mb-8">
                <ul className="space-y-3 text-xs text-[#7a6e67] font-medium">
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#c85a3c] shrink-0" />
                    <span className="font-bold text-[#4d3d37]">Unlimited daily recipe generations</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#c85a3c] shrink-0" />
                    <span>7-day interactive meal planner calendar</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#c85a3c] shrink-0" />
                    <span className="font-bold text-[#4d3d37]">One-click Instacart & Amazon Fresh delivery</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#c85a3c] shrink-0" />
                    <span>Advanced allergen-safety sensory filters</span>
                  </li>
                  <li className="flex items-center space-x-2.5">
                    <Check className="h-4 w-4 text-[#c85a3c] shrink-0" />
                    <span>Multi-device real-time household sync</span>
                  </li>
                </ul>
              </div>
            </div>

            <button
              onClick={onLaunchApp}
              className="w-full bg-[#c85a3c] text-white py-3.5 px-6 rounded-2xl font-bold text-xs hover:bg-opacity-95 transition-all shadow-md text-center"
            >
              Try Pro Free for 14 Days
            </button>
          </motion.div>

        </div>

      </div>
    </section>
  );
}
