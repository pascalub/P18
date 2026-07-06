/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  ChefHat, 
  Plus, 
  X, 
  Sparkles, 
  Mic, 
  MicOff, 
  Flame, 
  Clock, 
  CheckCircle, 
  ShoppingBag, 
  ArrowLeft, 
  Utensils, 
  HelpCircle, 
  Star, 
  Trash2, 
  Heart,
  MessageSquare,
  BookOpen,
  Sliders,
  ChevronRight,
  Printer,
  Copy,
  Check,
  Crown,
  BarChart2,
  RefreshCw,
  TrendingUp,
  PlusCircle,
  ArrowRight,
  CreditCard,
  Lock,
  Flag
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Recipe, UserPreferences, CookbookItem, TasteProfile } from "../types";
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  addDoc, 
  deleteDoc, 
  query, 
  where 
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

interface AppDashboardProps {
  initialSearchText?: string;
  onBackToLanding?: () => void;
  currentUser: string;
  onLogout: () => void;
}

export default function AppDashboard({ initialSearchText = "", onBackToLanding, currentUser, onLogout }: AppDashboardProps) {
  // --- STATE ---
  const [ingredientsText, setIngredientsText] = useState(initialSearchText);
  const [ingredientsList, setIngredientsList] = useState<string[]>([]);
  const [customIngredient, setCustomIngredient] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  
  // Cook Mode Interactive States
  const [checkedIngredients, setCheckedIngredients] = useState<{ [key: string]: boolean }>({});
  const [completedSteps, setCompletedSteps] = useState<{ [key: number]: boolean }>({});
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [chefNotes, setChefNotes] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  // Settings & Preferences
  const [settings, setSettings] = useState<UserPreferences>({
    dietary: "None",
    maxTime: "Any",
    cravings: "Anything",
    skillLevel: "Beginner"
  });

  // --- PRO CHEF & BILLING STATES ---
  const [isPro, setIsPro] = useState<boolean>(() => {
    const existingUsers = JSON.parse(localStorage.getItem("p18_users") || "[]");
    const found = existingUsers.find((u: any) => u.username.toLowerCase() === currentUser?.toLowerCase());
    if (found && found.plan) {
      return found.plan === "pro";
    }
    return localStorage.getItem(`p18_pro_${currentUser}`) === "true";
  });

  // Track searches_today + last_search_date per user
  const [searchesToday, setSearchesToday] = useState<number>(() => {
    const now = new Date();
    const lastSearchStr = localStorage.getItem(`p18_last_search_date_${currentUser}`);
    if (lastSearchStr) {
      const lastSearch = new Date(lastSearchStr);
      const diffTime = now.getTime() - lastSearch.getTime();
      if (diffTime >= 24 * 60 * 60 * 1000) {
        localStorage.setItem(`p18_searches_today_${currentUser}`, "0");
        return 0;
      }
    }
    const saved = localStorage.getItem(`p18_searches_today_${currentUser}`);
    return saved ? parseInt(saved, 10) : 0;
  });

  const [lastSearchDate, setLastSearchDate] = useState<string | null>(() => {
    return localStorage.getItem(`p18_last_search_date_${currentUser}`);
  });

  const [isAdDismissed, setIsAdDismissed] = useState(() => {
    return localStorage.getItem(`p18_ad_dismissed_${currentUser}`) === "true";
  });

  // Client-side dynamic image cache and loaders
  const [recipeImages, setRecipeImages] = useState<{ [recipeId: string]: string }>({});
  const [imageLoading, setImageLoading] = useState<{ [recipeId: string]: boolean }>({});

  const [generationCount, setGenerationCount] = useState<number>(() => {
    const saved = localStorage.getItem(`p18_gen_count_${currentUser}`);
    return saved ? parseInt(saved, 10) : 0;
  });
  const [showProModal, setShowProModal] = useState(false);
  const [showCustomRecipeModal, setShowCustomRecipeModal] = useState(false);

  // Paywall Checkout Form States
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCVC, setCardCVC] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "loading" | "success">("idle");
  const [paymentError, setPaymentError] = useState("");

  // Custom Recipe Form States
  const [customName, setCustomName] = useState("");
  const [customDesc, setCustomDesc] = useState("");
  const [customPrep, setCustomPrep] = useState("10 mins");
  const [customCook, setCustomCook] = useState("15 mins");
  const [customCals, setCustomCals] = useState<number>(350);
  const [customIngs, setCustomIngs] = useState("");
  const [customInst, setCustomInst] = useState("");

  // Cookbook & Saved State
  const [cookbook, setCookbook] = useState<CookbookItem[]>([]);
  const [activeTab, setActiveTab] = useState<"pantry" | "cookbook" | "profile" | "prochef" | "pricing">("pantry");

  // --- FIRESTORE USER PROFILE STATE ---
  const [userDoc, setUserDoc] = useState<any>(null);

  // --- FIRESTORE COMMUNITY & FAVORITES STATES ---
  const [communityRecipes, setCommunityRecipes] = useState<any[]>([]);
  const [favoritesList, setFavoritesList] = useState<any[]>([]);
  const [activeCookbookSubTab, setActiveCookbookSubTab] = useState<"favorites" | "community">("favorites");
  
  // Interactive comments state
  const [recipeComments, setRecipeComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState("");

  // Interactive report state
  const [reportSubmittedForId, setReportSubmittedForId] = useState<string | null>(null);

  // --- PRO CHEF PREMIUM TAB STATES ---
  const [selectedSwapIngredient, setSelectedSwapIngredient] = useState("Heavy Cream");
  const [selectedSwapGoal, setSelectedSwapGoal] = useState("Lower Calories");
  const [swapResult, setSwapResult] = useState<{
    ingredient: string;
    goal: string;
    alternative: string;
    ratio: string;
    impact: string;
    savings: string;
  } | null>(null);
  const [isSwapping, setIsSwapping] = useState(false);

  const [weeklyNutrition, setWeeklyNutrition] = useState(() => {
    const saved = localStorage.getItem(`p18_nutrition_${currentUser}`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return [
      { day: "Mon", calories: 1850, protein: 95, carbs: 190, fats: 65 },
      { day: "Tue", calories: 2100, protein: 110, carbs: 220, fats: 72 },
      { day: "Wed", calories: 1650, protein: 85, carbs: 160, fats: 55 },
      { day: "Thu", calories: 1980, protein: 105, carbs: 210, fats: 68 },
      { day: "Fri", calories: 2250, protein: 125, carbs: 240, fats: 80 },
      { day: "Sat", calories: 1900, protein: 100, carbs: 200, fats: 65 },
      { day: "Sun", calories: 1750, protein: 90, carbs: 180, fats: 60 }
    ];
  });

  const [activeChartDay, setActiveChartDay] = useState("Mon");
  
  // Log meal sub-form states
  const [logMealName, setLogMealName] = useState("");
  const [logMealCalories, setLogMealCalories] = useState("400");
  const [logMealProtein, setLogMealProtein] = useState("25");
  const [logMealCarbs, setLogMealCarbs] = useState("40");
  const [logMealFats, setLogMealFats] = useState("12");
  const [logSuccess, setLogSuccess] = useState(false);

  useEffect(() => {
    localStorage.setItem(`p18_nutrition_${currentUser}`, JSON.stringify(weeklyNutrition));
  }, [weeklyNutrition, currentUser]);

  useEffect(() => {
    if (recipes.length === 0) return;

    let isMounted = true;

    const loadImages = async () => {
      const cachedStr = localStorage.getItem("p18_recipe_image_cache") || "{}";
      const cache = JSON.parse(cachedStr);
      const updatedImages = { ...recipeImages };
      const loadingStates = { ...imageLoading };

      for (const recipe of recipes) {
        if (recipe.isCustom) continue; // Skip user uploads

        const cacheKey = recipe.name.toLowerCase().trim();
        if (cache[cacheKey]) {
          updatedImages[recipe.id] = cache[cacheKey];
          loadingStates[recipe.id] = false;
        } else {
          loadingStates[recipe.id] = true;
          if (isMounted) {
            setRecipeImages({ ...updatedImages });
            setImageLoading({ ...loadingStates });
          }

          try {
            const res = await fetch(`/api/chef/image?query=${encodeURIComponent(recipe.name)}`);
            if (res.ok) {
              const data = await res.json();
              if (data.imageUrl) {
                cache[cacheKey] = data.imageUrl;
                updatedImages[recipe.id] = data.imageUrl;
              } else {
                updatedImages[recipe.id] = recipe.imageUrl || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop";
              }
            } else {
              updatedImages[recipe.id] = recipe.imageUrl || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop";
            }
          } catch (e) {
            console.error("Error fetching recipe image:", e);
            updatedImages[recipe.id] = recipe.imageUrl || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop";
          } finally {
            loadingStates[recipe.id] = false;
          }
        }
      }

      if (isMounted) {
        localStorage.setItem("p18_recipe_image_cache", JSON.stringify(cache));
        setRecipeImages(updatedImages);
        setImageLoading(loadingStates);
      }
    };

    loadImages();

    return () => {
      isMounted = false;
    };
  }, [recipes, currentUser]);

  const SWAP_DATABASE: { [key: string]: { [goal: string]: { alternative: string; ratio: string; impact: string; savings: string } } } = {
    "Heavy Cream": {
      "Lower Calories": {
        alternative: "Greek Yogurt blended with Skim Milk",
        ratio: "1:1 ratio (equal parts yogurt and milk to match cream thickness)",
        impact: "Provides a delicious, slightly tangy acidity. Works wonderfully in creamy soups, cold dressings, and pasta sauces like Stroganoff. Caution: do not boil directly or it may curdle; fold in at the very end of cooking off-heat.",
        savings: "Slashes total fat by over 80% and cuts calories by ~150 kcal per half cup."
      },
      "Vegan Alternative": {
        alternative: "Chilled pure Coconut Cream or Cashew Cream",
        ratio: "1:1 ratio (use the solid cream from a chilled can of coconut milk)",
        impact: "Coconut cream adds a very faint, pleasant tropical sweetness. Cashew cream (soaked raw cashews blended with water) is completely neutral. Both bind beautifully in warm curries, hot sauces, and dense baked goods.",
        savings: "100% plant-based, dairy-free, zero animal hormones, and loaded with healthy medium-chain triglycerides (MCTs)."
      },
      "Low-Carb / Keto": {
        alternative: "Avocado Puree whisked with Unsweetened Almond Milk",
        ratio: "1:1 ratio (half puree, half almond milk)",
        impact: "Imparts a gorgeous pale green hue and an ultra-silky mouthfeel. Completely lactose-free. Excellent for cold sauces, chilled soups, smoothies, and raw dessert fillings.",
        savings: "Cuts carbs to less than 2g per serving, while adding heart-healthy monounsaturated fats and essential potassium."
      }
    },
    "Butter": {
      "Lower Calories": {
        alternative: "Unsweetened Organic Applesauce",
        ratio: "1:1 ratio (works best in baked goods like muffins, brownies, and cakes)",
        impact: "Keeps baked goods incredibly moist, soft, and tender. Since applesauce lacks fat, your baked treats will be denser and softer. Reduce oven temperature by 25°F to prevent excess browning.",
        savings: "Slashes calories by 90% and cuts all saturated fat to absolute zero."
      },
      "Vegan Alternative": {
        alternative: "Cold-Pressed Virgin Coconut Oil or Extra Virgin Olive Oil",
        ratio: "1:1 ratio for solid coconut oil; use 3/4 cup olive oil for every 1 cup of butter",
        impact: "Coconut oil behaves almost exactly like butter in baking (solidifies when cold). Olive oil is fantastic for savory pan-searing and roasting, adding a rich, fruity Mediterranean profile.",
        savings: "100% dairy-free, vegan, rich in antioxidants, and improves HDL cholesterol levels."
      },
      "Low-Carb / Keto": {
        alternative: "Ghee (Clarified Butter) or Avocado Oil",
        ratio: "1:1 ratio",
        impact: "Ghee has all dairy solids (lactose and casein) removed, resulting in a super-high smoke point of 485°F. It gives an incredibly rich, nutty toasted butter aroma, perfect for high-heat searing.",
        savings: "Virtually zero lactose/casein, perfect for clean keto, paleo, and gut-friendly lifestyles."
      }
    },
    "White Sugar": {
      "Lower Calories": {
        alternative: "Pure Organic Stevia Extract or Erythritol",
        ratio: "1:1 sweetness equivalency (check brand instructions; usually 1 tsp stevia blend = 1 cup sugar)",
        impact: "Provides clean sweetness without any glycemic spike. In baking, white sugar provides bulk and structure; removing it means cookies will be thinner and crispier. Add 1 tbsp of applesauce to retain moisture.",
        savings: "Reduces added sugar calories by 100% (saves ~770 kcal per cup of sugar replaced)."
      },
      "Low-Carb / Keto": {
        alternative: "Granular Monk Fruit Sweetener or Allulose",
        ratio: "1:1 ratio (drop-in replacement)",
        impact: "Allulose caramelizes, browns, and dissolves exactly like white sucrose, making it the absolute best keto baking agent. Monk fruit provides a crisp, ultra-clean sweet profile with zero bitter aftertaste.",
        savings: "Zero net carbs, zero glycemic impact, fully keto-compliant, and prevents tooth decay."
      }
    },
    "Whole Eggs": {
      "Lower Calories": {
        alternative: "Liquid Egg Whites",
        ratio: "2 egg whites (approx. 4 tbsp) to replace 1 whole egg",
        impact: "Retains 100% of the structural binding, whipping, and leavening properties in cakes, cookies, and scrambles, while losing the heavy yellow fat.",
        savings: "Reduces fat by 5g and cuts calories per egg from 75 kcal down to just 17 kcal."
      },
      "Vegan Alternative": {
        alternative: "Freshly Ground Flaxseed 'Flax Egg' or Chia Seed Gel",
        ratio: "1 tbsp flaxseed meal + 3 tbsp warm water (mix and let thicken for 5 minutes) = 1 egg",
        impact: "The soluble fiber in flax creates a mucilaginous gel that mimics egg-white albumin. It adds a lovely nutty flavor and texture, ideal for whole-wheat breads, oatmeal cookies, and dense cakes.",
        savings: "100% plant-based, adds 3g of healthy dietary fiber, and provides premium plant Omega-3 fatty acids."
      }
    },
    "Wheat Flour (Gluten)": {
      "Gluten-Free": {
        alternative: "1-to-1 Gluten-Free Baking Flour Blend (with Xanthan Gum)",
        ratio: "1:1 ratio",
        impact: "Xanthan gum acts as a gluten replacement, providing elasticity and binding. Perfect for cookies, cakes, pancakes, and thickening savory gravies.",
        savings: "100% wheat-free and gluten-free, preventing gut irritation and bloating."
      },
      "Low-Carb / Keto": {
        alternative: "Super-Fine Blanched Almond Flour",
        ratio: "1:1 ratio (requires 1 extra egg or binder because it lacks starch and gluten)",
        impact: "Creates an extremely tender, melt-in-your-mouth crumb with a rich almond aroma. Great for pie crusts, low-carb cookies, and keto breads. Watch closely as almond flour browns faster than wheat.",
        savings: "Replaces 75g of heavy starch carbs with heart-healthy monounsaturated fats, protein, and gut-healthy fiber."
      }
    },
    "Salt / Sodium": {
      "Lower Sodium": {
        alternative: "Coconut Aminos combined with Fresh Lemon Juice & Garlic Powder",
        ratio: "Use 1 tsp Coconut Aminos + 1/2 tsp Lemon Juice for every 1/2 tsp of salt",
        impact: "The citric acid in lemon juice triggers the same neural taste receptors as sodium chloride, making dishes taste salty with a fraction of the sodium. Coconut aminos add deep, rich fermented umami notes.",
        savings: "Cuts sodium content by 75-90% and helps lower blood pressure instantly."
      }
    }
  };

  const handleGenerateSwap = () => {
    setIsSwapping(true);
    setTimeout(() => {
      const match = SWAP_DATABASE[selectedSwapIngredient]?.[selectedSwapGoal];
      if (match) {
        setSwapResult({
          ingredient: selectedSwapIngredient,
          goal: selectedSwapGoal,
          ...match
        });
      } else {
        setSwapResult({
          ingredient: selectedSwapIngredient,
          goal: selectedSwapGoal,
          alternative: "Fresh Herbs & Lemon Zest infusion",
          ratio: "1:1 replacement or to taste",
          impact: "Brightens up the dish and enhances natural flavors without needing heavy fats, salts, or sugars.",
          savings: "Slashes calories, fats, or sodium to zero while loading the dish with bioactive antioxidants."
        });
      }
      setIsSwapping(false);
    }, 650);
  };

  const handleLogMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const cals = parseInt(logMealCalories, 10) || 0;
    const prot = parseInt(logMealProtein, 10) || 0;
    const carb = parseInt(logMealCarbs, 10) || 0;
    const fat = parseInt(logMealFats, 10) || 0;

    setWeeklyNutrition(prev => prev.map(item => {
      if (item.day === activeChartDay) {
        return {
          ...item,
          calories: item.calories + cals,
          protein: item.protein + prot,
          carbs: item.carbs + carb,
          fats: item.fats + fat
        };
      }
      return item;
    }));

    setLogSuccess(true);
    setTimeout(() => {
      setLogSuccess(false);
      setLogMealName("");
    }, 1500);
  };

  // Voice Recognition States
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const recognitionRef = useRef<any>(null);
  const isSpeechActiveRef = useRef(false);

  // Loading quotes rotation
  const [loadingQuoteIndex, setLoadingQuoteIndex] = useState(0);
  const loadingQuotes = [
    "Searing the garlic and onions...",
    "Deglazing the pan with a splash of wine...",
    "Perfecting the sauce reduction...",
    "Plating with a fresh sprig of sage...",
    "Aroma simulation is 99% complete...",
    "Consulting with Chef P18's private recipe index..."
  ];

  // Quick Ingredient suggestions
  const quickTags = [
    "Chicken", "Spinach", "Garlic", "Tomato", "Eggs", "Pasta", "Rice", "Onion", 
    "Mushrooms", "Lemon", "Cheese", "Beef", "Butter", "Olive Oil", "Potatoes"
  ];

  // --- FIRESTORE USER SYNC & LOADING UTILITIES ---
  const loadCommunityAndFavorites = async (user?: any) => {
    const currentUserObj = user || auth.currentUser;
    if (!currentUserObj) {
      // Avoid loading when auth state is not yet established to prevent permission errors
      return;
    }
    try {
      const recipesSnap = await getDocs(collection(db, "recipes"));
      const rList = recipesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCommunityRecipes(rList);

      const qFavs = query(collection(db, "favorites"), where("userId", "==", currentUserObj.uid));
      const favsSnap = await getDocs(qFavs);
      const fList = favsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setFavoritesList(fList);
    } catch (err) {
      console.error("Error loading community data:", err);
    }
  };

  const fetchComments = async (recipeId: string) => {
    if (!auth.currentUser) return;
    try {
      const q = collection(db, "recipes", recipeId, "comments");
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecipeComments(list);
    } catch (err) {
      console.error("Error fetching comments:", err);
    }
  };

  const handleAddComment = async (recipeId: string) => {
    if (!commentText.trim() || !auth.currentUser) return;
    try {
      const colRef = collection(db, "recipes", recipeId, "comments");
      const newComment = {
        userId: auth.currentUser.uid,
        text: commentText.trim(),
        createdAt: new Date().toISOString()
      };
      await addDoc(colRef, newComment);
      setCommentText("");
      await fetchComments(recipeId);
    } catch (err) {
      console.error("Error adding comment:", err);
    }
  };

  const handleDeleteComment = async (recipeId: string, commentId: string) => {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, "recipes", recipeId, "comments", commentId));
      await fetchComments(recipeId);
    } catch (err) {
      console.error("Error deleting comment:", err);
    }
  };

  const handleUpdateComment = async (recipeId: string, commentId: string) => {
    if (!editingCommentText.trim() || !auth.currentUser) return;
    try {
      await updateDoc(doc(db, "recipes", recipeId, "comments", commentId), {
        text: editingCommentText.trim()
      });
      setEditingCommentId(null);
      setEditingCommentText("");
      await fetchComments(recipeId);
    } catch (err) {
      console.error("Error updating comment:", err);
    }
  };

  const handleReportRecipe = async (recipeId: string, reason: string = "Reported by user") => {
    if (!auth.currentUser) return;
    try {
      const reportRef = doc(collection(db, "reports"));
      await setDoc(reportRef, {
        userId: auth.currentUser.uid,
        recipeId,
        reason,
        createdAt: new Date().toISOString()
      });
      setReportSubmittedForId(recipeId);
    } catch (err) {
      console.error("Error submitting report:", err);
    }
  };

  const handleToggleFavorite = async (recipe: Recipe) => {
    if (!auth.currentUser) return;
    const existingFav = favoritesList.find(f => f.recipeId === recipe.id);
    if (existingFav) {
      if (existingFav.userId !== auth.currentUser.uid) return;
      try {
        await deleteDoc(doc(db, "favorites", existingFav.id));
        setFavoritesList(prev => prev.filter(f => f.id !== existingFav.id));
      } catch (err) {
        console.error("Error removing favorite:", err);
      }
    } else {
      try {
        const recipeRef = doc(db, "recipes", recipe.id);
        const recipeSnap = await getDoc(recipeRef);
        if (!recipeSnap.exists()) {
          await setDoc(recipeRef, {
            userId: auth.currentUser.uid,
            title: recipe.name,
            description: recipe.description,
            ingredients: recipe.hasIngredients.map(i => `${i.amount} of ${i.name}`),
            steps: recipe.instructions,
            image_url: recipe.imageUrl || "",
            is_ai_generated: !recipe.isCustom,
            createdAt: new Date().toISOString()
          });
        }

        const favRef = doc(collection(db, "favorites"));
        const newFav = {
          userId: auth.currentUser.uid,
          recipeId: recipe.id,
          createdAt: new Date().toISOString()
        };
        await setDoc(favRef, newFav);
        setFavoritesList(prev => [...prev, { id: favRef.id, ...newFav }]);
      } catch (err) {
        console.error("Error adding favorite:", err);
      }
    }
  };

  const handleDeletePublishedRecipe = async (recipeId: string) => {
    if (!auth.currentUser) return;
    try {
      const recipeRef = doc(db, "recipes", recipeId);
      const snap = await getDoc(recipeRef);
      if (snap.exists() && snap.data().userId === auth.currentUser.uid) {
        await deleteDoc(recipeRef);
        
        // Decrement published_count by 1
        const userRef = doc(db, "users", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const newCount = Math.max(0, (userSnap.data().published_count || 1) - 1);
          await updateDoc(userRef, { published_count: newCount });
          if (userDoc) {
            setUserDoc({ ...userDoc, published_count: newCount });
          }
        }

        await loadCommunityAndFavorites();
      }
    } catch (err) {
      console.error("Error deleting published recipe:", err);
    }
  };

  // Convert favoritesList + communityRecipes into CookbookItems
  useEffect(() => {
    if (auth.currentUser) {
      const mergedCookbook: CookbookItem[] = favoritesList.map(fav => {
        const matchedRecipe = communityRecipes.find(r => r.id === fav.recipeId);
        if (matchedRecipe) {
          const mappedRecipe: Recipe = {
            id: matchedRecipe.id,
            name: matchedRecipe.title || matchedRecipe.name || "Untitled Recipe",
            description: matchedRecipe.description || "",
            prepTime: matchedRecipe.prepTime || "10 mins",
            cookTime: matchedRecipe.cookTime || "15 mins",
            totalTime: matchedRecipe.totalTime || "25 mins",
            calories: matchedRecipe.calories || 350,
            hasIngredients: (matchedRecipe.ingredients || []).map((ing: string) => {
              const parts = ing.split(" of ");
              return { amount: parts[0] || "To taste", name: parts[1] || ing };
            }),
            missingIngredients: [],
            instructions: matchedRecipe.steps || [],
            isCustom: !matchedRecipe.is_ai_generated,
            imageUrl: matchedRecipe.image_url || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop",
            nutrients: matchedRecipe.nutrients || { protein: "18g", carbs: "35g", fat: "12g" }
          };
          return {
            id: fav.id,
            recipe: mappedRecipe,
            rating: 5,
            userNotes: "Saved community recipe",
            cookedAt: fav.createdAt
          };
        }
        return null;
      }).filter(Boolean) as CookbookItem[];

      setCookbook(mergedCookbook);
    }
  }, [communityRecipes, favoritesList]);

  // Handle selected recipe comments fetching
  useEffect(() => {
    if (selectedRecipe) {
      fetchComments(selectedRecipe.id);
      setReportSubmittedForId(null);
    }
  }, [selectedRecipe]);

  // --- INITIALIZATION ---
  useEffect(() => {
    const fetchUserAndSync = async (user: any) => {
      if (user) {
        const userRef = doc(db, "users", user.uid);
        try {
          const todayStr = new Date().toISOString().split('T')[0];
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data();
            
            // Auto reset searches_today if last_search_date is not today
            if (data.last_search_date !== todayStr) {
              await updateDoc(userRef, {
                searches_today: 0,
                last_search_date: todayStr
              });
              data.searches_today = 0;
              data.last_search_date = todayStr;
            }

            setUserDoc(data);
            setIsPro(data.plan === "pro");
            setSearchesToday(data.searches_today);
            setLastSearchDate(data.last_search_date);
          } else {
            // Create user profile if missing
            const initialData = {
              email: user.email || "",
              displayName: currentUser || user.displayName || "chef_user",
              plan: "free",
              searches_today: 0,
              published_count: 0,
              last_search_date: todayStr,
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, initialData);
            setUserDoc(initialData);
            setIsPro(false);
            setSearchesToday(0);
            setLastSearchDate(todayStr);
          }
        } catch (err) {
          console.error("Error fetching or syncing user profile:", err);
        }
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        fetchUserAndSync(user);
        loadCommunityAndFavorites(user);
      }
    });

    // Load local storage cookbook for current user
    const savedCookbook = localStorage.getItem(`p18_cookbook_${currentUser}`);
    if (savedCookbook) {
      try {
        setCookbook(JSON.parse(savedCookbook));
      } catch (e) {
        console.error(e);
      }
    } else {
      setCookbook([]);
    }

    // Load custom settings if any exist for this user
    const savedSettings = localStorage.getItem(`p18_settings_${currentUser}`);
    if (savedSettings) {
      try {
        setSettings(JSON.parse(savedSettings));
      } catch (e) {
        console.error(e);
      }
    } else {
      // Look up dietary or skill level from registration
      const existingUsers = JSON.parse(localStorage.getItem("p18_users") || "[]");
      const found = existingUsers.find((u: any) => u.username.toLowerCase() === currentUser.toLowerCase());
      if (found) {
        setSettings({
          dietary: found.dietary || "None",
          maxTime: "Any",
          cravings: "Anything",
          skillLevel: found.skillLevel || "Beginner"
        });
      } else {
        setSettings({
          dietary: "None",
          maxTime: "Any",
          cravings: "Anything",
          skillLevel: "Beginner"
        });
      }
    }

    // Load initial text if search was passed
    if (initialSearchText) {
      const items = initialSearchText
        .split(",")
        .map(i => i.trim())
        .filter(i => i.length > 0);
      if (items.length > 0) {
        setIngredientsList(items);
      }
    }

    return () => {
      unsubscribe();
    };
  }, [initialSearchText, currentUser]);

  // Persist settings changes
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(`p18_settings_${currentUser}`, JSON.stringify(settings));
    }
  }, [settings, currentUser]);

  // Fetch comments when selected recipe changes
  useEffect(() => {
    if (selectedRecipe) {
      fetchComments(selectedRecipe.id);
    }
  }, [selectedRecipe]);

  // Loading Quotes Rotator
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingQuoteIndex((prev) => (prev + 1) % loadingQuotes.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Sync Cookbook to Local Storage
  const saveCookbookToLocal = (newCookbook: CookbookItem[]) => {
    setCookbook(newCookbook);
    localStorage.setItem(`p18_cookbook_${currentUser}`, JSON.stringify(newCookbook));
  };

  // --- VOICE INPUT HANDLER ---
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
        isSpeechActiveRef.current = true;
        setSpeechError("");
      };

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        if (text) {
          setIngredientsText(prev => prev ? `${prev}, ${text}` : text);
          // Parse spoke ingredients
          const list = text.split(/\s+and\s+|\s*,\s*|\s+with\s+/i)
            .map((item: string) => item.trim())
            .filter((item: string) => item.length > 0);
          
          setIngredientsList(prev => {
            const combined = [...prev, ...list];
            return Array.from(new Set(combined));
          });
        }
      };

      rec.onerror = (e: any) => {
        console.warn("Speech Recognition Event Warning:", e);
        if (e.error === "not-allowed") {
          setSpeechError("Microphone access was denied. Please check site permissions.");
        } else if (e.error === "no-speech") {
          setSpeechError("No speech was detected. Please try again or type.");
        } else {
          setSpeechError("Microphone not available or couldn't hear. Please type!");
        }
        setIsListening(false);
        isSpeechActiveRef.current = false;
      };

      rec.onend = () => {
        setIsListening(false);
        isSpeechActiveRef.current = false;
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setSpeechError("Speech recognition is not supported in this browser. Try Chrome or Safari!");
      return;
    }

    if (isListening || isSpeechActiveRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn("Failed to stop SpeechRecognition:", e);
      }
      setIsListening(false);
      isSpeechActiveRef.current = false;
    } else {
      try {
        isSpeechActiveRef.current = true; // Set active early to avoid double-triggers
        recognitionRef.current.start();
      } catch (e: any) {
        console.warn("Failed to start SpeechRecognition:", e);
        if (e.name === "InvalidStateError" || (e.message && e.message.includes("already started"))) {
          setIsListening(true);
          isSpeechActiveRef.current = true;
        } else {
          isSpeechActiveRef.current = false;
          setIsListening(false);
          setSpeechError("Failed to start voice input. Please type ingredients.");
        }
      }
    }
  };

  // --- INGREDIENTS LIST HANDLERS ---
  const handleAddCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    const val = customIngredient.trim();
    if (val && !ingredientsList.includes(val)) {
      setIngredientsList(prev => [...prev, val]);
      setIngredientsText(prev => prev ? `${prev}, ${val}` : val);
      setCustomIngredient("");
    }
  };

  const handleToggleTag = (tag: string) => {
    if (ingredientsList.includes(tag)) {
      setIngredientsList(prev => prev.filter(i => i !== tag));
    } else {
      setIngredientsList(prev => [...prev, tag]);
    }
  };

  const handleRemoveIngredient = (item: string) => {
    setIngredientsList(prev => prev.filter(i => i !== item));
  };

  const handleClearPantry = () => {
    setIngredientsList([]);
    setIngredientsText("");
    setErrorMsg("");
  };

  // --- RECIPE GENERATION API CALL ---
  const handleGenerateRecipes = async () => {
    if (ingredientsList.length === 0 && ingredientsText.trim() === "") {
      setErrorMsg("Tell P18 what ingredients you have in your fridge first!");
      return;
    }

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    let currentSearches = searchesToday;
    let userPlan = isPro ? "pro" : "free";

    if (auth.currentUser) {
      const userRef = doc(db, "users", auth.currentUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          userPlan = data.plan || "free";
          if (data.last_search_date !== todayStr) {
            currentSearches = 0;
            await updateDoc(userRef, {
              searches_today: 0,
              last_search_date: todayStr
            });
          } else {
            currentSearches = data.searches_today || 0;
          }
        }
      } catch (err) {
        console.error("Failed to sync search limits with Firestore:", err);
      }
    }

    if (userPlan === "free" && currentSearches >= 3) {
      setErrorMsg("You have reached your 3 free searches for today! Upgrade to Pro Chef to search and cook unlimited gourmet meals.");
      setShowProModal(true);
      return;
    }

    setErrorMsg("");
    setIsGenerating(true);
    setSelectedRecipe(null);
    setRecipes([]);

    const ingredientsString = ingredientsList.length > 0 
      ? ingredientsList.join(", ") 
      : ingredientsText;

    // Build user recipe rating history to personalize suggestions
    const ratedRecipesList = cookbook.map(item => ({
      recipeName: item.recipe.name,
      rating: item.rating || 3
    }));

    try {
      const response = await fetch("/api/chef/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredients: ingredientsString,
          settings,
          ratedRecipes: ratedRecipesList
        }),
      });

      const data = await response.json();
      if (response.ok && data.recipes) {
        setRecipes(data.recipes);
        
        // Increment search count
        const nextSearches = currentSearches + 1;
        setSearchesToday(nextSearches);
        setLastSearchDate(todayStr);

        if (auth.currentUser) {
          try {
            const userRef = doc(db, "users", auth.currentUser.uid);
            await updateDoc(userRef, {
              searches_today: nextSearches,
              last_search_date: todayStr
            });
            if (userDoc) {
              setUserDoc({ ...userDoc, searches_today: nextSearches, last_search_date: todayStr });
            }
          } catch (err) {
            console.error("Failed to increment search count in Firestore:", err);
          }
        }
      } else {
        setErrorMsg(data.error || "Chef P18 is having trouble thinking in the kitchen. Please try again.");
      }
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to reach Chef P18. Is your internet active?");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- COOK MODE HANDLERS ---
  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    // Initialize checked ingredients & completed steps
    const initialChecked: { [key: string]: boolean } = {};
    recipe.hasIngredients.forEach(ing => {
      initialChecked[ing.name] = true; // By default, user has these ingredients checked
    });
    setCheckedIngredients(initialChecked);
    setCompletedSteps({});
    setRating(0);
    setChefNotes("");
    
    // Check if this recipe is already in cookbook to show saved status
    const existing = cookbook.find(item => item.recipe.id === recipe.id);
    setIsSaved(!!existing);
    if (existing) {
      setRating(existing.rating || 0);
      setChefNotes(existing.userNotes || "");
    }
  };

  const handleToggleIngredient = (ingName: string) => {
    setCheckedIngredients(prev => ({
      ...prev,
      [ingName]: !prev[ingName]
    }));
  };

  const handleToggleStep = (stepIdx: number) => {
    setCompletedSteps(prev => ({
      ...prev,
      [stepIdx]: !prev[stepIdx]
    }));
  };

  const handleSaveRecipeToCookbook = async () => {
    if (!selectedRecipe || !auth.currentUser) return;

    try {
      // 1. Check if recipe is already in recipes collection, if not add it
      const recipeRef = doc(db, "recipes", selectedRecipe.id);
      const recipeSnap = await getDoc(recipeRef);
      if (!recipeSnap.exists()) {
        await setDoc(recipeRef, {
          userId: auth.currentUser.uid,
          title: selectedRecipe.name,
          description: selectedRecipe.description,
          ingredients: selectedRecipe.hasIngredients.map(i => `${i.amount} of ${i.name}`),
          steps: selectedRecipe.instructions,
          image_url: selectedRecipe.imageUrl || "",
          is_ai_generated: !selectedRecipe.isCustom,
          createdAt: new Date().toISOString()
        });
      }

      // 2. Check if already favorited
      const existingFav = favoritesList.find(f => f.recipeId === selectedRecipe.id);
      if (!existingFav) {
        const favRef = doc(collection(db, "favorites"));
        await setDoc(favRef, {
          userId: auth.currentUser.uid,
          recipeId: selectedRecipe.id,
          createdAt: new Date().toISOString()
        });
      }

      // 3. Reload community and favorites
      await loadCommunityAndFavorites();
      setIsSaved(true);
    } catch (err) {
      console.error("Error saving recipe to cookbook:", err);
    }
  };

  const handleDeleteFromCookbook = async (recipeId: string) => {
    if (!auth.currentUser) return;
    const existingFav = favoritesList.find(f => f.recipeId === recipeId);
    if (existingFav && existingFav.userId === auth.currentUser.uid) {
      try {
        await deleteDoc(doc(db, "favorites", existingFav.id));
        await loadCommunityAndFavorites();
        if (selectedRecipe && selectedRecipe.id === recipeId) {
          setIsSaved(false);
          setRating(0);
          setChefNotes("");
        }
      } catch (err) {
        console.error("Error deleting favorite:", err);
      }
    }
  };

  const handleSaveCustomRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim() || !auth.currentUser) return;

    let userPlan = isPro ? "pro" : "free";
    let currentPublishedCount = 0;

    const userRef = doc(db, "users", auth.currentUser.uid);
    try {
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data();
        userPlan = userData.plan || "free";
        currentPublishedCount = userData.published_count || 0;
      }
    } catch (err) {
      console.error("Failed to fetch user state before publishing:", err);
    }

    if (userPlan === "free" && currentPublishedCount >= 3) {
      setErrorMsg("You have reached your free limit of 3 custom published recipes! Upgrade to Pro to publish more.");
      setShowCustomRecipeModal(false);
      setShowProModal(true);
      return;
    }

    // Parse ingredients
    const ingsArray = customIngs
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // Parse instructions
    const instsArray = customInst
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // Use a default category image based on recipe name
    let imageUrl = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1000&auto=format&fit=crop";
    const q = customName.toLowerCase();
    for (const key of ["rice", "jollof", "soup", "pasta", "cake", "burger", "salad", "pizza", "dessert", "chicken", "beef", "meat pie", "puff puff", "suya", "fufu"]) {
      if (q.includes(key)) {
        if (key.includes("jollof") || key === "rice") {
          imageUrl = "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?q=80&w=1000&auto=format&fit=crop";
        } else if (key.includes("soup")) {
          imageUrl = "https://images.unsplash.com/photo-1547592165-e1d17fed6005?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "pasta") {
          imageUrl = "https://images.unsplash.com/photo-1572656631137-7935297eff55?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "burger") {
          imageUrl = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "cake" || key === "dessert") {
          imageUrl = "https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "puff puff") {
          imageUrl = "https://images.unsplash.com/photo-1551024601-bec78aea704b?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "meat pie") {
          imageUrl = "https://images.unsplash.com/photo-1608039755401-742074f0548d?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "suya") {
          imageUrl = "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1000&auto=format&fit=crop";
        } else if (key === "fufu") {
          imageUrl = "https://images.unsplash.com/photo-1601050690597-df056fb4ce78?q=80&w=1000&auto=format&fit=crop";
        }
        break;
      }
    }

    try {
      const recipeRef = doc(collection(db, "recipes"));
      const newRecipeId = recipeRef.id;
      const createdAtStr = new Date().toISOString();
      const newRecipeData = {
        userId: auth.currentUser.uid,
        title: customName,
        description: customDesc || "A custom-crafted family secret masterpiece.",
        ingredients: ingsArray,
        steps: instsArray.length > 0 ? instsArray : ["Prepare ingredients and cook to perfection!"],
        image_url: imageUrl,
        is_ai_generated: false,
        createdAt: createdAtStr
      };

      await setDoc(recipeRef, newRecipeData);

      // Increment published_count by 1
      const nextCount = currentPublishedCount + 1;
      await updateDoc(userRef, { published_count: nextCount });
      if (userDoc) {
        setUserDoc({ ...userDoc, published_count: nextCount });
      }

      // Also automatically favorite it so it shows in their cookbook
      const favRef = doc(collection(db, "favorites"));
      const favId = favRef.id;
      const newFavData = {
        userId: auth.currentUser.uid,
        recipeId: newRecipeId,
        createdAt: createdAtStr
      };
      await setDoc(favRef, newFavData);

      // Optimistically update states so the count and list in "My Cookbook" update on screen immediately!
      const optRecipe = {
        id: newRecipeId,
        ...newRecipeData
      };
      const optFav = {
        id: favId,
        ...newFavData
      };

      setCommunityRecipes(prev => [optRecipe, ...prev]);
      setFavoritesList(prev => [optFav, ...prev]);

      // Reload in background to ensure perfect synchronization with server database state
      await loadCommunityAndFavorites();

      // Reset form states
      setCustomName("");
      setCustomDesc("");
      setCustomPrep("10 mins");
      setCustomCook("15 mins");
      setCustomCals(350);
      setCustomIngs("");
      setCustomInst("");
      setShowCustomRecipeModal(false);
    } catch (err) {
      console.error("Error publishing custom recipe:", err);
    }
  };

  const handleCompletePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || !cardNumber.trim() || !cardExpiry.trim() || !cardCVC.trim()) {
      setPaymentError("Please fill out all payment fields to unlock Pro Chef.");
      return;
    }
    setPaymentError("");
    setPaymentStatus("loading");

    // Delightful simulated server processing
    setTimeout(() => {
      localStorage.setItem(`p18_pro_${currentUser}`, "true");
      setIsPro(true);
      setPaymentStatus("success");
    }, 1800);
  };

  // Calculate active taste profile details
  const getTasteProfile = (): TasteProfile => {
    const favoriteCuisines: string[] = [];
    const savedCount = cookbook.length;
    
    cookbook.forEach(item => {
      // Find possible tags like 'Pasta', 'Soup', etc.
      if (item.recipe.name.toLowerCase().includes("pasta")) favoriteCuisines.push("Italian");
      if (item.recipe.name.toLowerCase().includes("taco") || item.recipe.name.toLowerCase().includes("fajita")) favoriteCuisines.push("Mexican");
      if (item.recipe.name.toLowerCase().includes("curry") || item.recipe.name.toLowerCase().includes("tikka")) favoriteCuisines.push("Indian");
      if (item.recipe.name.toLowerCase().includes("stir") || item.recipe.name.toLowerCase().includes("ramen")) favoriteCuisines.push("Asian");
    });

    const uniqueCuisines = Array.from(new Set(favoriteCuisines));
    return {
      dislikedIngredients: cookbook.filter(c => (c.rating || 0) <= 2).flatMap(c => c.recipe.missingIngredients.map(mi => mi.name)),
      preferredCuisines: uniqueCuisines.length > 0 ? uniqueCuisines : ["Gourmet Comfort", "Fresh Greens", "Quick Simmers"],
      favoriteRecipesCount: savedCount
    };
  };

  const tasteProfile = getTasteProfile();

  // Helper to copy shopping list
  const [copiedShop, setCopiedShop] = useState(false);
  const handleCopyShoppingList = () => {
    if (!selectedRecipe) return;
    const listText = selectedRecipe.missingIngredients
      .map(item => `- ${item.amount} of ${item.name} (Aisle: ${item.aisle})`)
      .join("\n");
    navigator.clipboard.writeText(`P18 Shopping List for ${selectedRecipe.name}:\n\n${listText}`);
    setCopiedShop(true);
    setTimeout(() => setCopiedShop(false), 2000);
  };

  return (
    <div id="p18-workspace" className="min-h-screen bg-[#faf6f0] text-[#3e3431] flex flex-col font-sans">
      {/* Header bar */}
      <header id="app-header" className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#ebdcd0] py-3 px-4 md:px-8 flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 shadow-sm">
        <div className="w-full md:w-auto flex justify-between items-center">
          <div className="flex items-center space-x-3 cursor-pointer animate-fade-in" onClick={onBackToLanding}>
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

          {/* User actions on mobile (visible only on mobile) */}
          <div className="flex md:hidden items-center space-x-2">
            {!isPro ? (
              <button
                onClick={() => setShowProModal(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[10px] uppercase tracking-wider px-2 py-1.5 rounded-lg border border-amber-600/10 shadow-sm"
              >
                <span>👑 Go Pro</span>
              </button>
            ) : (
              <span className="bg-amber-50 text-amber-700 font-extrabold text-[9px] uppercase tracking-wider px-2 py-1.5 rounded-lg border border-amber-200">
                <span>👑 PRO</span>
              </span>
            )}
            <button
              onClick={onLogout}
              className="text-[10px] font-black uppercase text-[#c85a3c] bg-[#c85a3c]/10 px-2 py-1.5 rounded-lg border border-[#c85a3c]/25"
            >
              Out
            </button>
          </div>
        </div>

        {/* Tab Controls */}
        <nav className="flex space-x-1 bg-[#f5ebe0] p-1 rounded-xl overflow-x-auto max-w-full">
          <button
            onClick={() => { setActiveTab("pantry"); setSelectedRecipe(null); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 ${
              activeTab === "pantry" ? "bg-white text-[#c85a3c] shadow-sm" : "text-[#7a6e67] hover:text-[#c85a3c]"
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Kitchen Pantry</span>
            <span className="sm:hidden">Pantry</span>
          </button>
          <button
            onClick={() => { setActiveTab("cookbook"); setSelectedRecipe(null); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 ${
              activeTab === "cookbook" ? "bg-white text-[#c85a3c] shadow-sm" : "text-[#7a6e67] hover:text-[#c85a3c]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">My Cookbook ({cookbook.length})</span>
            <span className="sm:hidden">Cookbook ({cookbook.length})</span>
          </button>
          <button
            onClick={() => { setActiveTab("profile"); setSelectedRecipe(null); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 ${
              activeTab === "profile" ? "bg-white text-[#c85a3c] shadow-sm" : "text-[#7a6e67] hover:text-[#c85a3c]"
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Taste Profile</span>
            <span className="sm:hidden">Taste</span>
          </button>
          <button
            onClick={() => { setActiveTab("prochef"); setSelectedRecipe(null); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 ${
              activeTab === "prochef" ? "bg-white text-amber-600 shadow-sm border border-amber-100" : "text-[#7a6e67] hover:text-amber-600"
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            <span className="hidden sm:inline">👑 Pro Chef</span>
            <span className="sm:hidden">Pro Chef</span>
          </button>
          <button
            onClick={() => { setActiveTab("pricing"); setSelectedRecipe(null); }}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 ${
              activeTab === "pricing" ? "bg-white text-[#c85a3c] shadow-sm" : "text-[#7a6e67] hover:text-[#c85a3c]"
            }`}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pricing & Plan</span>
            <span className="sm:hidden">Pricing</span>
          </button>
        </nav>

        {/* User Greeting & Logout Actions */}
        <div className="hidden md:flex items-center space-x-3.5">
          {!isPro ? (
            <button
              onClick={() => setShowProModal(true)}
              className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[11px] uppercase tracking-wider px-3 py-1.5 rounded-xl border border-amber-600/10 flex items-center space-x-1.5 shadow-sm hover:scale-102 active:scale-98 transition-all"
            >
              <span>👑 Go Pro ($8)</span>
            </button>
          ) : (
            <span className="bg-amber-50 text-amber-700 font-extrabold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-xl border border-amber-200 flex items-center space-x-1 shadow-sm">
              <span>👑 PRO CHEF</span>
            </span>
          )}

          <div className="flex items-center space-x-2 bg-[#f5ebe0]/60 px-3 py-1 rounded-xl border border-[#ebdcd0]/40">
            <div className="h-5 w-5 rounded-full bg-[#c85a3c] text-white flex items-center justify-center text-[10px] font-black uppercase">
              {currentUser.substring(0, 2)}
            </div>
            <span className="text-[11px] font-black text-[#4d3d37]">{currentUser}</span>
          </div>

          <button
            onClick={onLogout}
            className="text-[11px] font-black uppercase text-[#c85a3c] hover:text-[#b04a2f] transition-colors bg-[#c85a3c]/10 hover:bg-[#c85a3c]/15 px-3 py-1.5 rounded-xl border border-[#c85a3c]/25"
          >
            Sign Out
          </button>

          {onBackToLanding && (
            <button 
              onClick={onBackToLanding}
              className="hidden lg:flex items-center space-x-1 text-xs font-semibold text-[#7a6e67] hover:text-[#c85a3c] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Exit Workspace</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* PERSISTENT PRO ADVERTISEMENT BANNER */}
        <AnimatePresence>
          {!isPro && !isAdDismissed && (
            <motion.div 
              initial={{ opacity: 0, y: -15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.95, transition: { duration: 0.25 } }}
              className="col-span-1 lg:col-span-12 bg-gradient-to-r from-amber-500/10 via-[#c85a3c]/15 to-amber-500/10 border-2 border-dashed border-[#c85a3c]/30 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between text-center md:text-left gap-4 shadow-sm relative overflow-hidden"
            >
              <div className="flex items-center space-x-3.5 pr-8">
                <div className="bg-[#c85a3c] text-white p-2.5 rounded-2xl flex items-center justify-center shadow shrink-0">
                  <Sparkles className="h-5 w-5 text-amber-300 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#4d3d37] flex items-center justify-center md:justify-start gap-1">
                    👑 Upgrade to P18 Pro Chef
                    <span className="bg-[#c85a3c]/10 text-[#c85a3c] text-[9px] font-extrabold px-1.5 py-0.5 rounded-md border border-[#c85a3c]/25 uppercase tracking-wider">Only $8</span>
                  </h4>
                  <p className="text-xs text-[#7a6e67] mt-0.5 font-semibold leading-relaxed">
                    Unlock unlimited daily searches, fully reveal all 3 recipe suggestions, and publish unlimited custom cookbook masterpieces!
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2 shrink-0 w-full md:w-auto justify-center">
                <button
                  onClick={() => setActiveTab("pricing")}
                  className="bg-[#c85a3c] hover:bg-opacity-95 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md border border-[#c85a3c] flex items-center space-x-1"
                >
                  <span>See Pricing</span>
                  <span>➜</span>
                </button>
                <button
                  onClick={() => {
                    setIsAdDismissed(true);
                    localStorage.setItem(`p18_ad_dismissed_${currentUser}`, "true");
                  }}
                  className="p-2 rounded-xl bg-white hover:bg-stone-100 text-[#7a6e67] border border-[#ebdcd0] transition-all"
                  aria-label="Dismiss Advertisement"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* VIEW 1: PANTRY GENERATOR TAB */}
        {activeTab === "pantry" && !selectedRecipe && (
          <>
            {/* Left Column: Kitchen controls */}
            <div className="col-span-1 lg:col-span-5 flex flex-col space-y-6">
              
              {/* Ingredient Input Box */}
              <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[#c85a3c]"></div>
                
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#4d3d37] flex items-center">
                      <Utensils className="h-5 w-5 text-[#c85a3c] mr-2" />
                      What's in your Kitchen?
                    </h2>
                    <p className="text-xs text-[#7a6e67]">List any items in your fridge, pantry, or freezer.</p>
                  </div>
                  {ingredientsList.length > 0 && (
                    <button 
                      onClick={handleClearPantry}
                      className="text-xs font-bold text-red-500 hover:text-red-600 flex items-center space-x-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>

                {/* Quick Add Tag Suggestions */}
                <div className="mb-4">
                  <p className="text-[11px] font-bold text-[#7a6e67] mb-2 uppercase tracking-wide">Quick Tap to Add:</p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                    {quickTags.map((tag) => {
                      const isActive = ingredientsList.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => handleToggleTag(tag)}
                          className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                            isActive 
                              ? "bg-[#ebdcd0] border-[#c85a3c] text-[#c85a3c] font-bold" 
                              : "bg-[#fcfbf9] border-[#e3ded8] text-[#7a6e67] hover:border-[#c85a3c]"
                          }`}
                        >
                          {tag} {isActive ? "✓" : "+"}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Voice / Text Add Form */}
                <form onSubmit={handleAddCustomIngredient} className="relative mb-4">
                  <input
                    type="text"
                    value={customIngredient}
                    onChange={(e) => setCustomIngredient(e.target.value)}
                    placeholder="Type an ingredient (e.g. Garlic, Beef)"
                    className="w-full bg-[#fdfdfc] border border-[#e3ded8] rounded-2xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-1 focus:ring-[#c85a3c] focus:border-[#c85a3c] text-[#4d3d37]"
                  />
                  <div className="absolute right-2 top-2 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={toggleListening}
                      title="Dictate with voice"
                      className={`p-1.5 rounded-lg transition-colors ${
                        isListening ? "bg-red-500 text-white animate-pulse" : "bg-[#f5ebe0] text-[#7a6e67] hover:bg-[#c85a3c] hover:text-white"
                      }`}
                    >
                      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>
                    <button
                      type="submit"
                      title="Add ingredient"
                      className="p-1.5 rounded-lg bg-[#c85a3c] text-white hover:bg-opacity-90 transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </form>

                {speechError && <p className="text-xs text-red-500 mb-2 font-medium">{speechError}</p>}

                {/* Ingredients Tag Cloud */}
                <div className="min-h-24 bg-[#faf8f5] border border-dashed border-[#e0d6cd] rounded-2xl p-3 flex flex-wrap gap-2 content-start">
                  {ingredientsList.length === 0 ? (
                    <div className="text-center w-full my-auto py-4 text-xs text-[#a49a94]">
                      <ChefHat className="h-8 w-8 mx-auto mb-2 text-[#ebdcd0]" />
                      <span>Your cooking rack is empty. Tap tags above or type them in.</span>
                    </div>
                  ) : (
                    ingredientsList.map((item) => (
                      <span 
                        key={item} 
                        className="bg-white text-[#4d3d37] text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-[#ebdcd0] flex items-center space-x-1.5 shadow-sm"
                      >
                        <span>{item}</span>
                        <button 
                          type="button" 
                          onClick={() => handleRemoveIngredient(item)}
                          className="text-[#a49a94] hover:text-red-500 transition-colors"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Advanced Preferences Panel */}
              <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                <h3 className="text-base font-bold text-[#4d3d37] mb-4 flex items-center">
                  <Sliders className="h-4 w-4 text-[#7a8a72] mr-2" />
                  Customize Chef P18 Settings
                </h3>

                <div className="space-y-4 text-xs">
                  {/* Dietary Constraints */}
                  <div>
                    <label className="block font-bold text-[#7a6e67] mb-1.5 uppercase tracking-wide">Dietary Plan</label>
                    <div className="grid grid-cols-3 gap-2">
                      {["None", "Vegetarian", "Vegan", "Gluten-Free", "Keto", "Dairy-Free"].map((diet) => (
                        <button
                          key={diet}
                          type="button"
                          onClick={() => setSettings(prev => ({ ...prev, dietary: diet }))}
                          className={`py-2 rounded-xl text-center font-medium border transition-all ${
                            settings.dietary === diet 
                              ? "bg-[#7a8a72] border-[#7a8a72] text-white font-semibold" 
                              : "bg-[#fcfbf9] border-[#e3ded8] text-[#7a6e67] hover:border-[#7a8a72]"
                          }`}
                        >
                          {diet}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Constraints & Cravings */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-[#7a6e67] mb-1.5 uppercase tracking-wide">Max Prep Time</label>
                      <select
                        value={settings.maxTime}
                        onChange={(e) => setSettings(prev => ({ ...prev, maxTime: e.target.value }))}
                        className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#7a8a72] text-[#4d3d37]"
                      >
                        <option value="Any">⏰ Any Time</option>
                        <option value="15 mins">⚡ Fast (Under 15m)</option>
                        <option value="30 mins">⏳ Under 30m</option>
                        <option value="45 mins">🍲 Under 45m</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#7a6e67] mb-1.5 uppercase tracking-wide">Craving Style</label>
                      <select
                        value={settings.cravings}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (!isPro && ["Michelin-Star Plating", "Molecular Gastronomy", "Royal Palace Feast"].includes(val)) {
                            setShowProModal(true);
                            return;
                          }
                          setSettings(prev => ({ ...prev, cravings: val }));
                        }}
                        className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#7a8a72] text-[#4d3d37]"
                      >
                        <option value="Anything">🍳 Anything</option>
                        <option value="Italian">🍝 Italian</option>
                        <option value="Mexican">🌮 Mexican</option>
                        <option value="Asian">🍜 Asian Curry/Stirfry</option>
                        <option value="Healthy">🥗 Clean & Healthy</option>
                        <option value="Comfort food">🧀 Rich Comfort Food</option>
                        <option value="Michelin-Star Plating">👑 Michelin-Star Plating (Pro)</option>
                        <option value="Molecular Gastronomy">👑 Molecular Gastronomy (Pro)</option>
                        <option value="Royal Palace Feast">👑 Royal Palace Feast (Pro)</option>
                      </select>
                    </div>
                  </div>

                  {/* Chef Skill Level */}
                  <div>
                    <label className="block font-bold text-[#7a6e67] mb-1.5 uppercase tracking-wide">Kitchen Skill Level</label>
                    <div className="grid grid-cols-3 gap-2">
                      {["Beginner", "Intermediate", "Advanced"].map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setSettings(prev => ({ ...prev, skillLevel: level }))}
                          className={`py-2 rounded-xl text-center font-medium border transition-all ${
                            settings.skillLevel === level 
                              ? "bg-[#c85a3c] border-[#c85a3c] text-white font-semibold" 
                              : "bg-[#fcfbf9] border-[#e3ded8] text-[#7a6e67] hover:border-[#c85a3c]"
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* CTA Button to Generate */}
              <button
                onClick={handleGenerateRecipes}
                disabled={isGenerating}
                className="w-full bg-[#c85a3c] text-white py-4 px-6 rounded-3xl font-bold hover:bg-opacity-95 transition-all shadow-lg shadow-[#c85a3c]/15 flex items-center justify-center space-x-2 text-base"
              >
                <Sparkles className="h-5 w-5 animate-spin-slow" />
                <span>Ask Chef P18 What To Cook</span>
              </button>

              {errorMsg && (
                <div className="p-4 bg-red-50 text-red-700 text-xs rounded-2xl border border-red-200 font-medium">
                  ⚠️ {errorMsg}
                </div>
              )}
            </div>

            {/* Right Column: Suggested Recipes Results */}
            <div className="col-span-1 lg:col-span-7 flex flex-col justify-start">
              <AnimatePresence mode="wait">
                {isGenerating ? (
                  /* Chef Cooking Animation */
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-3xl p-8 shadow-md border border-[#ebdcd0] text-center min-h-[400px] flex flex-col justify-center items-center"
                  >
                    {/* Animated Chef Icon */}
                    <div className="relative mb-6">
                      <div className="absolute inset-0 bg-[#c85a3c]/10 rounded-full blur-xl animate-pulse"></div>
                      <div className="relative bg-[#c85a3c] text-white p-6 rounded-full shadow-lg">
                        <ChefHat className="h-12 w-12 animate-bounce" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-[#4d3d37] mb-2">Chef P18 is in the Kitchen!</h3>
                    <p className="text-sm text-[#7a6e67] max-w-sm mb-6">
                      Matching your ingredients with gourmet culinary frameworks. Almost ready to serve...
                    </p>
                    
                    {/* Progress tag */}
                    <div className="bg-[#faf6f0] px-4 py-2.5 rounded-2xl border border-[#ebdcd0] max-w-xs w-full">
                      <p className="text-xs font-semibold text-[#c85a3c] animate-pulse">
                        {loadingQuotes[loadingQuoteIndex]}
                      </p>
                    </div>
                  </motion.div>
                ) : recipes.length > 0 ? (
                  /* 3 Recipe Output options */
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-6"
                  >
                    <div className="flex justify-between items-center px-1">
                      <div>
                        <h2 className="text-xl font-black text-[#4d3d37]">Chef suggestions for today:</h2>
                        <p className="text-xs text-[#7a6e67]">Selected based on your exact fridge ingredients & taste profile.</p>
                      </div>
                      <span className="bg-[#7a8a72]/15 text-[#5c6e53] text-[10px] font-bold px-2.5 py-1 rounded-full border border-[#7a8a72]/35 uppercase tracking-wider">
                        3 options generated
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
                      {recipes.map((recipe, idx) => {
                        const isLocked = !isPro && idx > 0;
                        return (
                          <motion.div
                            key={recipe.id}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            whileHover={isLocked ? {} : { y: -4 }}
                            onClick={() => {
                              if (isLocked) {
                                setShowProModal(true);
                                return;
                              }
                              handleSelectRecipe(recipe);
                            }}
                            className={`bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md border border-[#ebdcd0] flex flex-col md:flex-row cursor-pointer transition-all duration-300 relative ${isLocked ? "bg-stone-50" : ""}`}
                          >
                            {/* Dish Image */}
                            <div className={`md:w-1/3 h-48 md:h-auto relative bg-[#ebdcd0] overflow-hidden ${isLocked ? "filter blur-sm select-none pointer-events-none" : ""}`}>
                              <img 
                                src={recipe.imageUrl} 
                                alt={recipe.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                              />
                              <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm py-1 px-2.5 rounded-xl border border-[#ebdcd0] flex items-center space-x-1 shadow-sm">
                                <Clock className="h-3 w-3 text-[#c85a3c]" />
                                <span className="text-[10px] font-bold text-[#4d3d37]">{recipe.totalTime}</span>
                              </div>
                            </div>

                            {/* Details */}
                            <div className={`p-6 md:w-2/3 flex flex-col justify-between ${isLocked ? "filter blur-md select-none pointer-events-none" : ""}`}>
                              <div>
                                <div className="flex justify-between items-start mb-2">
                                  <h3 className="text-lg font-bold text-[#4d3d37] leading-tight hover:text-[#c85a3c] transition-colors">
                                    {recipe.name}
                                  </h3>
                                  <span className="bg-[#faf6f0] text-[#7a6e67] text-[10px] font-semibold py-1 px-2.5 rounded-full border border-[#ebdcd0]">
                                    🔥 {recipe.calories} kcal
                                  </span>
                                </div>
                                <p className="text-xs text-[#7a6e67] line-clamp-2 mb-4 leading-relaxed">
                                  {recipe.description}
                                </p>

                                {/* Ingredient Match Meter */}
                                <div className="mb-4">
                                  <div className="flex justify-between text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1.5">
                                    <span>Ingredient match:</span>
                                    <span className="text-[#c85a3c]">
                                      {recipe.hasIngredients.length} / {recipe.hasIngredients.length + recipe.missingIngredients.length} items on hand
                                    </span>
                                  </div>
                                  <div className="w-full bg-[#f5ebe0] h-1.5 rounded-full overflow-hidden">
                                    <div 
                                      className="bg-[#c85a3c] h-full rounded-full" 
                                      style={{ width: `${(recipe.hasIngredients.length / (recipe.hasIngredients.length + recipe.missingIngredients.length)) * 100}%` }}
                                    ></div>
                                  </div>
                                </div>
                              </div>

                              <div className="flex justify-between items-center pt-2 border-t border-[#f5ebe0]">
                                <div className="flex flex-wrap gap-1 max-w-[70%]">
                                  {recipe.hasIngredients.slice(0, 3).map((ing, i) => (
                                    <span key={i} className="bg-[#ebeee6] text-[#5c6e53] text-[9px] font-semibold px-2 py-0.5 rounded-md">
                                      ✓ {ing.name}
                                    </span>
                                  ))}
                                  {recipe.missingIngredients.length > 0 && (
                                    <span className="bg-amber-50 text-amber-700 text-[9px] font-semibold px-2 py-0.5 rounded-md border border-amber-200">
                                      + {recipe.missingIngredients.length} need shopping
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs font-bold text-[#c85a3c] flex items-center hover:translate-x-1 transition-transform">
                                  View Recipe <ChevronRight className="h-4 w-4" />
                                </span>
                              </div>
                            </div>

                            {/* LOCK OVERLAY */}
                            {isLocked && (
                              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#4d3d37]/35 backdrop-blur-[2px] p-4 text-center">
                                <div className="bg-white/95 text-[#c85a3c] p-3 rounded-2xl flex items-center justify-center shadow-lg mb-2.5 border border-[#ebdcd0]">
                                  <Lock className="h-5 w-5" />
                                </div>
                                <h4 className="text-sm font-black text-white drop-shadow-sm mb-1">
                                  Unlock Gourmet Suggestion #{idx + 1}
                                </h4>
                                <p className="text-[11px] text-stone-100 drop-shadow-sm max-w-xs mb-3 font-medium">
                                  Only 1 recipe is visible on the Free Plan. Upgrade to Pro Chef to view all 3 daily matching recipes fully!
                                </p>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowProModal(true);
                                  }}
                                  className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[10px] uppercase tracking-wider py-2 px-4 rounded-xl shadow border border-amber-600/10 flex items-center space-x-1 hover:scale-103 active:scale-97 transition-all cursor-pointer"
                                >
                                  <span>Unlock with Pro</span>
                                  <span>👑</span>
                                </button>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                ) : (
                  /* Initial Welcome State */
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white rounded-3xl p-8 shadow-md border border-[#ebdcd0] text-center min-h-[450px] flex flex-col justify-center items-center"
                  >
                    <div className="bg-[#faf6f0] p-4 rounded-full border border-[#ebdcd0] mb-6">
                      <ChefHat className="h-12 w-12 text-[#c85a3c] animate-pulse" />
                    </div>
                    <h3 className="text-xl font-bold text-[#4d3d37] mb-2">Welcome to Your AI Cooking Studio</h3>
                    <p className="text-xs text-[#7a6e67] max-w-sm mb-6 leading-relaxed">
                      Enter ingredients on the left (e.g. leftover chicken breast, tomato paste, garlic) to see 3 customized gourmet meals created instantly.
                    </p>

                    {/* Pre-filled tags help */}
                    <div className="bg-[#faf6f0] p-4 rounded-2xl border border-[#ebdcd0] max-w-md w-full text-left">
                      <h4 className="text-xs font-bold text-[#4d3d37] uppercase tracking-wide mb-2 flex items-center">
                        <Sparkles className="h-3.5 w-3.5 text-[#c85a3c] mr-1" />
                        P18 Pro Tip:
                      </h4>
                      <p className="text-[11px] text-[#7a6e67] leading-relaxed">
                        Specify details like <strong>"20 minutes"</strong>, <strong>"something light"</strong>, or dietary plans like <strong>"Gluten-free"</strong> to completely custom-tailor the plating.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </>
        )}

        {/* VIEW 2: ACTIVE RECIPE COOKING STUDIO */}
        {selectedRecipe && (
          <div className="col-span-1 lg:col-span-12">
            <button
              onClick={() => setSelectedRecipe(null)}
              className="mb-6 flex items-center space-x-1.5 text-xs font-semibold text-[#7a6e67] hover:text-[#c85a3c] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Suggestions</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Side: Cooking steps & details */}
              <div className="col-span-1 lg:col-span-8 space-y-6">
                
                {/* Recipe Hero Cover */}
                <div className="bg-white rounded-3xl overflow-hidden shadow-md border border-[#ebdcd0] relative">
                  <div className="h-64 md:h-80 w-full relative bg-[#ebdcd0]">
                    <img 
                      src={selectedRecipe.imageUrl} 
                      alt={selectedRecipe.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                    <div className="absolute bottom-6 left-6 right-6 text-white">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="bg-[#c85a3c] text-white text-[10px] font-black uppercase tracking-wider py-1 px-3 rounded-md">
                          Gourmet Recipe
                        </span>
                        <span className="bg-white/20 backdrop-blur-md text-white text-[10px] font-bold py-1 px-2.5 rounded-md">
                          🔥 {selectedRecipe.calories} kcal
                        </span>
                      </div>
                      <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight mb-2">
                        {selectedRecipe.name}
                      </h1>
                      <p className="text-xs text-stone-200 line-clamp-2 leading-relaxed">
                        {selectedRecipe.description}
                      </p>
                    </div>
                  </div>

                  {/* High level stats bar */}
                  <div className="grid grid-cols-4 divide-x divide-[#f5ebe0] bg-[#fcfbf9] border-t border-[#ebdcd0] py-4 text-center">
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Prep time</span>
                      <span className="font-bold text-sm text-[#4d3d37]">{selectedRecipe.prepTime}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Cook time</span>
                      <span className="font-bold text-sm text-[#4d3d37]">{selectedRecipe.cookTime}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Total Time</span>
                      <span className="font-bold text-sm text-[#c85a3c]">{selectedRecipe.totalTime}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-[#7a6e67]">Difficulty</span>
                      <span className="font-bold text-sm text-green-700">Beginner Friendly</span>
                    </div>
                  </div>
                </div>

                {/* Interactive Steps list */}
                <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                  <h3 className="text-lg font-bold text-[#4d3d37] mb-4 flex items-center">
                    <Utensils className="h-5 w-5 text-[#c85a3c] mr-2" />
                    Interactive Step-by-Step Instructions
                  </h3>
                  <p className="text-xs text-[#7a6e67] mb-6">Check off each completed milestone to keep cooking structured.</p>

                  <div className="space-y-4">
                    {selectedRecipe.instructions.map((step, idx) => {
                      const isDone = completedSteps[idx];
                      return (
                        <div 
                          key={idx}
                          onClick={() => handleToggleStep(idx)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3 ${
                            isDone 
                              ? "bg-[#ebeee6] border-[#7a8a72] text-[#5c6e53]" 
                              : "bg-[#fdfdfc] border-[#ebdcd0] hover:border-[#7a8a72]"
                          }`}
                        >
                          <div className={`mt-0.5 h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all ${
                            isDone 
                              ? "bg-[#7a8a72] border-[#7a8a72] text-white" 
                              : "border-[#ebdcd0] text-[#7a6e67]"
                          }`}>
                            {isDone ? "✓" : idx + 1}
                          </div>
                          <div className="flex-1">
                            <p className={`text-xs leading-relaxed ${isDone ? "line-through opacity-85 font-medium" : "text-[#4d3d37]"}`}>
                              {step}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Substitution Tip Box */}
                {selectedRecipe.substitutionTip && (
                  <div className="bg-[#ebdcd0]/20 rounded-3xl p-6 border border-[#ebdcd0] relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-[#7a8a72]"></div>
                    <h4 className="text-sm font-bold text-[#4d3d37] mb-1 flex items-center">
                      💡 Chef P18's Substitution Tip:
                    </h4>
                    <p className="text-xs text-[#7a6e67] leading-relaxed">
                      {selectedRecipe.substitutionTip}
                    </p>
                  </div>
                )}

                {/* Comments & Community Moderation Section */}
                <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0] mt-6">
                  <div className="flex justify-between items-center mb-4 border-b border-[#ebdcd0] pb-3">
                    <h3 className="text-base font-bold text-[#4d3d37] flex items-center">
                      <MessageSquare className="h-5 w-5 text-[#c85a3c] mr-2" />
                      Community Comments
                    </h3>
                    <button
                      onClick={() => handleReportRecipe(selectedRecipe.id)}
                      className="text-[10px] uppercase font-black text-amber-600 hover:text-amber-700 bg-amber-50 px-2 py-1 rounded border border-amber-200 transition-colors flex items-center gap-1"
                    >
                      <Flag className="h-3 w-3" />
                      <span>{reportSubmittedForId === selectedRecipe.id ? "Reported" : "Report Recipe"}</span>
                    </button>
                  </div>

                  {reportSubmittedForId === selectedRecipe.id && (
                    <div className="p-3 bg-green-50 text-green-700 text-xs rounded-xl border border-green-200 font-semibold mb-4 animate-pulse">
                      ✓ Thanks, we'll review this.
                    </div>
                  )}

                  {/* Comment input form */}
                  <div className="mb-6">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Share your thoughts on this culinary creation..."
                      rows={2}
                      className="w-full text-xs p-3 bg-[#fdfdfc] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={() => handleAddComment(selectedRecipe.id)}
                        className="bg-[#c85a3c] hover:bg-opacity-95 text-white font-extrabold text-xs px-3.5 py-2 rounded-xl transition-all shadow-sm"
                      >
                        Post Comment
                      </button>
                    </div>
                  </div>

                  {/* Comment list */}
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                    {recipeComments.length === 0 ? (
                      <p className="text-xs text-stone-400 italic text-center py-4">No comments yet. Be the first to start the conversation!</p>
                    ) : (
                      recipeComments.map((comment) => {
                        const isOwnComment = comment.userId === auth.currentUser?.uid;
                        const isEditing = editingCommentId === comment.id;

                        return (
                          <div key={comment.id} className="bg-[#faf6f0]/40 border border-[#ebdcd0]/40 p-3.5 rounded-2xl relative">
                            <div className="flex justify-between items-start mb-1.5">
                              <span className="text-[10px] font-bold text-[#c85a3c] tracking-wide uppercase">
                                Chef {comment.userId === auth.currentUser?.uid ? "You" : comment.userId.substring(0, 5)}
                              </span>
                              <span className="text-[9px] font-medium text-stone-400">
                                {comment.createdAt ? new Date(comment.createdAt).toLocaleDateString() : ""}
                              </span>
                            </div>

                            {isEditing ? (
                              <div>
                                <textarea
                                  value={editingCommentText}
                                  onChange={(e) => setEditingCommentText(e.target.value)}
                                  rows={2}
                                  className="w-full text-xs p-2 bg-white border border-[#e3ded8] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                                />
                                <div className="flex justify-end space-x-2 mt-2">
                                  <button
                                    onClick={() => setEditingCommentId(null)}
                                    className="text-[10px] font-bold text-stone-500 hover:text-stone-600"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={() => handleUpdateComment(selectedRecipe.id, comment.id)}
                                    className="bg-[#7a8a72] text-white text-[10px] font-black px-2.5 py-1 rounded-md"
                                  >
                                    Save
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="text-xs text-[#4d3d37] leading-relaxed font-medium">
                                {comment.text}
                              </p>
                            )}

                            {isOwnComment && !isEditing && (
                              <div className="flex justify-end space-x-2 mt-2 pt-1 border-t border-dashed border-[#ebdcd0]/40">
                                <button
                                  onClick={() => {
                                    setEditingCommentId(comment.id);
                                    setEditingCommentText(comment.text);
                                  }}
                                  className="text-[9px] font-bold text-[#7a8a72] hover:text-[#5c6e53] uppercase tracking-wide"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteComment(selectedRecipe.id, comment.id)}
                                  className="text-[9px] font-bold text-red-500 hover:text-red-600 uppercase tracking-wide"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Right Side: Ingredients checklist & shopping list */}
              <div className="col-span-1 lg:col-span-4 space-y-6">
                
                {/* Ingredients Check-off Panel */}
                <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                  <h3 className="text-base font-bold text-[#4d3d37] mb-1">
                    Ingredients Checkoff
                  </h3>
                  <p className="text-xs text-[#7a6e67] mb-4">Tap to toggle what you have prepared or already measured.</p>

                  <div className="space-y-2.5">
                    {/* Items on Hand */}
                    {selectedRecipe.hasIngredients.map((item, idx) => {
                      const isChecked = checkedIngredients[item.name];
                      return (
                        <div 
                          key={`has-${idx}`}
                          onClick={() => handleToggleIngredient(item.name)}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#ebeee6]/40 border border-[#ebeee6] cursor-pointer"
                        >
                          <span className={`text-xs font-medium flex items-center space-x-2 ${isChecked ? "line-through text-stone-400" : "text-stone-700"}`}>
                            <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
                            <span>{item.name}</span>
                          </span>
                          <span className="text-xs font-bold text-[#7a8a72]">{item.amount}</span>
                        </div>
                      );
                    })}

                    {/* Missing Items requiring shopping */}
                    {selectedRecipe.missingIngredients.map((item, idx) => (
                      <div 
                        key={`missing-${idx}`}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/50 border border-amber-100"
                      >
                        <span className="text-xs font-bold text-amber-900 flex items-center space-x-2">
                          <span className="inline-block w-2 h-2 rounded-full bg-amber-500"></span>
                          <span>{item.name}</span>
                        </span>
                        <div className="text-right">
                          <span className="block text-xs font-bold text-amber-700">{item.amount}</span>
                          <span className="text-[9px] uppercase font-black text-amber-500">{item.aisle}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing Ingredients Shopping List */}
                {selectedRecipe.missingIngredients.length > 0 && (
                  <div className="bg-[#7a8a72]/10 rounded-3xl p-6 border border-[#7a8a72]/20">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-xs font-black text-[#5c6e53] uppercase tracking-wider flex items-center">
                        <ShoppingBag className="h-4 w-4 mr-1.5" />
                        Auto-Generated Shopping List
                      </h4>
                      <button
                        onClick={handleCopyShoppingList}
                        className="p-1 rounded bg-white border border-[#7a8a72]/30 hover:border-[#7a8a72] transition-colors"
                        title="Copy Shopping List"
                      >
                        {copiedShop ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3 text-[#5c6e53]" />}
                      </button>
                    </div>
                    
                    <p className="text-[11px] text-[#7a6e67] mb-3">Items sorted by grocery store aisle to save time:</p>
                    
                    {/* Group by Aisle */}
                    <div className="space-y-3">
                      {["Produce", "Pantry", "Meat", "Dairy", "Spices"].map((aisle) => {
                        const items = selectedRecipe.missingIngredients.filter(i => i.aisle === aisle);
                        if (items.length === 0) return null;
                        return (
                          <div key={aisle} className="bg-white/60 p-2.5 rounded-xl">
                            <span className="text-[10px] font-black text-[#5c6e53] uppercase tracking-wide border-b border-[#7a8a72]/15 pb-0.5 block mb-1">
                              {aisle} Aisle
                            </span>
                            <ul className="text-xs text-[#7a6e67] list-disc list-inside space-y-0.5 font-medium">
                              {items.map((item, i) => (
                                <li key={i}>{item.name} ({item.amount})</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Save, Rate & Learn Panel */}
                <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                  <h3 className="text-base font-bold text-[#4d3d37] mb-1">
                    Rate This Meal & Learn
                  </h3>
                  <p className="text-xs text-[#7a6e67] mb-4">Chef P18 remembers your rating and improves his suggestions next time!</p>

                  {/* Rating Stars */}
                  <div className="flex justify-center space-x-1.5 mb-4">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const isActive = (hoveredRating || rating) >= starValue;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onMouseEnter={() => setHoveredRating(starValue)}
                          onMouseLeave={() => setHoveredRating(0)}
                          onClick={() => setRating(starValue)}
                          className="p-1 transition-transform hover:scale-110"
                        >
                          <Star className={`h-8 w-8 ${isActive ? "fill-yellow-400 text-yellow-400" : "text-stone-300"}`} />
                        </button>
                      );
                    })}
                  </div>

                  {/* Chef Notes input */}
                  <textarea
                    value={chefNotes}
                    onChange={(e) => setChefNotes(e.target.value)}
                    placeholder="Add cooking notes (e.g. 'Loved it with more chili flake!')"
                    rows={3}
                    className="w-full text-xs p-3 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37] mb-4"
                  />

                  <button
                    onClick={handleSaveRecipeToCookbook}
                    className={`w-full py-3 rounded-xl font-bold text-xs transition-colors shadow-sm flex items-center justify-center space-x-2 ${
                      isSaved 
                        ? "bg-[#7a8a72] text-white hover:bg-opacity-95" 
                        : "bg-[#c85a3c] text-white hover:bg-opacity-95"
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>{isSaved ? "Saved to Cookbook" : "Add to Cookbook & Train AI"}</span>
                  </button>

                  {isSaved && (
                    <button
                      onClick={() => handleDeleteFromCookbook(selectedRecipe.id)}
                      className="w-full text-center mt-3 text-xs font-bold text-red-500 hover:text-red-600 block transition-colors"
                    >
                      Delete from Cookbook
                    </button>
                  )}
                </div>

              </div>

            </div>
          </div>
        )}

        {/* VIEW 3: COOKBOOK ARCHIVE */}
        {activeTab === "cookbook" && (
          <div className="col-span-1 lg:col-span-12">
            <div className="flex justify-between items-center mb-6 flex-wrap gap-4">
              <div>
                <h2 className="text-2xl font-black text-[#4d3d37]">My Personal Cookbook</h2>
                <p className="text-xs text-[#7a6e67]">Every saved dish trains Chef P18's neural profile.</p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => {
                    const customCount = cookbook.filter(item => item.recipe.isCustom).length;
                    if (!isPro && customCount >= 3) {
                      setErrorMsg("You have reached your free limit of 3 custom published recipes! Upgrade to Pro to publish more.");
                      setShowProModal(true);
                      return;
                    }
                    setShowCustomRecipeModal(true);
                  }}
                  className="bg-[#7a8a72] hover:bg-opacity-95 text-white text-xs font-extrabold py-2 px-4 rounded-xl shadow-sm transition-all flex items-center space-x-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Custom Recipe</span>
                </button>
                <span className="bg-[#c85a3c] text-white text-xs font-bold py-2 px-3.5 rounded-xl shadow-sm">
                  📚 {cookbook.length} recipes saved
                </span>
              </div>
            </div>

            {cookbook.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center shadow-md border border-[#ebdcd0] max-w-lg mx-auto mt-8">
                <BookOpen className="h-16 w-16 text-[#ebdcd0] mx-auto mb-4" />
                <h3 className="text-lg font-bold text-[#4d3d37] mb-1">Your Cookbook is empty</h3>
                <p className="text-xs text-[#7a6e67] leading-relaxed mb-6">
                  Select a recipe in the kitchen pantry, give it a rating, and click "Add to Cookbook" to begin building your secret gourmet menu, or click the button below to add your own custom handmade family secrets.
                </p>
                <div className="flex items-center justify-center space-x-3">
                  <button
                    onClick={() => setActiveTab("pantry")}
                    className="bg-[#c85a3c] text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-opacity-95 transition-all"
                  >
                    Go to Kitchen Pantry
                  </button>
                  <button
                    onClick={() => {
                      const customCount = cookbook.filter(item => item.recipe.isCustom).length;
                      if (!isPro && customCount >= 3) {
                        setErrorMsg("You have reached your free limit of 3 custom published recipes! Upgrade to Pro to publish more.");
                        setShowProModal(true);
                        return;
                      }
                      setShowCustomRecipeModal(true);
                    }}
                    className="bg-[#7a8a72] text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-opacity-95 transition-all flex items-center space-x-1"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Custom Recipe</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cookbook.map((item) => (
                  <div 
                    key={item.id}
                    className="bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md border border-[#ebdcd0] flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 relative bg-stone-100 overflow-hidden">
                        <img 
                          src={item.recipe.imageUrl} 
                          alt={item.recipe.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={() => handleDeleteFromCookbook(item.recipe.id)}
                          className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 text-stone-400 hover:text-red-500 transition-colors shadow"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="p-5">
                        <div className="flex justify-between items-start mb-1.5">
                          <h3 
                            onClick={() => handleSelectRecipe(item.recipe)}
                            className="font-bold text-base text-[#4d3d37] hover:text-[#c85a3c] cursor-pointer line-clamp-1"
                          >
                            {item.recipe.name}
                          </h3>
                          <div className="flex space-x-0.5 text-yellow-400">
                            {Array.from({ length: item.rating || 0 }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>

                        <p className="text-xs text-[#7a6e67] line-clamp-2 leading-relaxed mb-3">
                          {item.recipe.description}
                        </p>

                        {item.userNotes && (
                          <div className="bg-[#faf6f0] p-2.5 rounded-xl text-[11px] italic text-[#7a6e67] border border-[#ebdcd0] mt-2">
                            " {item.userNotes} "
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 pt-0 border-t border-[#f5ebe0] flex justify-between items-center bg-[#fafaf8]">
                      <span className="text-[10px] font-semibold text-[#a49a94]">
                        Cooked {new Date(item.cookedAt).toLocaleDateString()}
                      </span>
                      <button
                        onClick={() => handleSelectRecipe(item.recipe)}
                        className="text-xs font-bold text-[#c85a3c] flex items-center hover:translate-x-0.5 transition-transform"
                      >
                        Cook Again ➜
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: PERSONALIZED TASTE PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="col-span-1 lg:col-span-12">
            <h2 className="text-2xl font-black text-[#4d3d37] mb-2">My Personalized Taste Profile</h2>
            <p className="text-xs text-[#7a6e67] mb-8">P18's neural map of your unique taste, allergies, and ingredient ratings.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Stat Card 1: Active preferences */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#ebdcd0] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[#c85a3c]"></div>
                <h3 className="font-bold text-sm text-[#4d3d37] mb-3 uppercase tracking-wider">Culinary preferences</h3>
                <div className="space-y-3">
                  <div>
                    <span className="block text-[10px] font-bold text-[#7a6e67] uppercase">Dietary Strategy:</span>
                    <span className="text-xs font-semibold text-[#c85a3c]">{settings.dietary}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-[#7a6e67] uppercase">Cooking level:</span>
                    <span className="text-xs font-semibold text-[#4d3d37]">{settings.skillLevel}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-[#7a6e67] uppercase">Craving selection:</span>
                    <span className="text-xs font-semibold text-stone-700">{settings.cravings}</span>
                  </div>
                </div>
              </div>

              {/* Stat Card 2: Preferred Cuisines */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#ebdcd0] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[#7a8a72]"></div>
                <h3 className="font-bold text-sm text-[#4d3d37] mb-3 uppercase tracking-wider">Top Taste Profiles</h3>
                <div className="flex flex-wrap gap-1.5">
                  {tasteProfile.preferredCuisines.map((cuisine, i) => (
                    <span key={i} className="bg-[#ebeee6] text-[#5c6e53] text-[10px] font-bold px-3 py-1.5 rounded-xl border border-[#7a8a72]/30">
                      🥘 {cuisine}
                    </span>
                  ))}
                </div>
              </div>

              {/* Stat Card 3: Neural training count */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#ebdcd0] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-[#ebdcd0]"></div>
                <h3 className="font-bold text-sm text-[#4d3d37] mb-2 uppercase tracking-wider">Neural Training Progress</h3>
                <p className="text-xs text-[#7a6e67] mb-3">Your cookbook provides continuous feedback to the core Gemini models.</p>
                <div className="flex items-baseline space-x-1">
                  <span className="text-3xl font-black text-[#c85a3c]">{cookbook.length}</span>
                  <span className="text-xs font-medium text-[#7a6e67]">meals evaluated</span>
                </div>
              </div>

            </div>

            {/* Neural alignment chart info */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#ebdcd0] mt-8 flex flex-col md:flex-row items-center justify-between">
              <div className="mb-6 md:mb-0 max-w-xl">
                <h3 className="font-bold text-lg text-[#4d3d37] mb-1.5 flex items-center">
                  <Sparkles className="h-5 w-5 text-[#c85a3c] mr-2" />
                  Continuous Taste Matching active
                </h3>
                <p className="text-xs text-[#7a6e67] leading-relaxed">
                  Every time you rate a recipe with 4 or 5 stars, the ingredients and culinary style are reinforced in the generation engine. Low ratings (1 or 2 stars) act as active negatives to ensure those flavors are avoided.
                </p>
              </div>
              <div className="bg-[#faf6f0] p-4 rounded-2xl border border-[#ebdcd0] text-center w-full md:w-auto">
                <span className="text-[10px] font-black uppercase text-[#7a8a72] block mb-1">Neural Alignment</span>
                <span className="text-base font-extrabold text-[#4d3d37]">
                  {cookbook.length > 5 ? "🎯 Fully Calibrated" : "⚙️ Training (Need 5+ Cooked Meals)"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: PRO CHEF PREMIUM TAB */}
        {activeTab === "prochef" && (
          <div className="col-span-1 lg:col-span-12 space-y-8">
            {!isPro ? (
              /* GATED PREVIEW COVER WITH BLURRED BACKGROUND */
              <div className="relative rounded-[32px] border border-[#ebdcd0] bg-white shadow-xl overflow-hidden p-4 md:p-8 min-h-[500px] flex flex-col items-center justify-center">
                
                {/* Simulated/Blurred Premium Dashboard Background for high conversion */}
                <div className="absolute inset-0 filter blur-[8px] pointer-events-none select-none opacity-20 p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7 space-y-6">
                    <div className="h-40 bg-stone-100 rounded-3xl"></div>
                    <div className="h-60 bg-stone-100 rounded-3xl"></div>
                  </div>
                  <div className="lg:col-span-5 space-y-6">
                    <div className="h-96 bg-stone-100 rounded-3xl"></div>
                  </div>
                </div>

                {/* Glassmorphism Paywall Card */}
                <div className="relative z-10 max-w-xl mx-auto p-8 md:p-12 text-center bg-white/90 backdrop-blur-md rounded-3xl border border-amber-500/10 shadow-lg flex flex-col items-center">
                  <div className="bg-amber-100 p-4.5 rounded-2xl text-amber-600 mb-6 shadow-sm">
                    <Crown className="h-10 w-10 fill-amber-500" />
                  </div>
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black uppercase px-3 py-1 rounded-full border border-amber-300 mb-3 tracking-wider">
                    👑 Exclusive Pro Suite
                  </span>
                  <h2 className="text-3xl font-black text-[#4d3d37] tracking-tight leading-none mb-4">
                    Unlock Premium Pro Chef Suite
                  </h2>
                  <p className="text-xs text-[#7a6e67] leading-relaxed max-w-md mb-8">
                    Gain exclusive access to the clinical-grade **Weekly Nutrition Breakdown**, live target calorie ring monitors, and our state-of-the-art **Advanced Ingredient Chemical Swap Engine**.
                  </p>
                  
                  <div className="bg-[#faf6f0] p-4 rounded-2xl border border-[#ebdcd0] w-full text-left space-y-3 mb-8">
                    <div className="flex items-center space-x-2 text-xs font-bold text-[#4d3d37]">
                      <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                      <span>Interactive Weekly Micronutrient Tracker</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-bold text-[#4d3d37]">
                      <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                      <span>AI Culinary Chemistry Swap Suggestion Engine</span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-bold text-[#4d3d37]">
                      <Check className="h-4 w-4 text-[#7a8a72] shrink-0" />
                      <span>Custom Recipe Uploads & Unlimited AI Generations</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowProModal(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-md hover:scale-101 transition-all flex items-center space-x-2 cursor-pointer"
                  >
                    <span>Upgrade to Pro Chef for $8.00</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <p className="text-[10px] text-[#a49a94] mt-3 font-semibold">One-time payment. Lifetime access. Satisfaction guaranteed.</p>
                </div>
              </div>
            ) : (
              /* THE REAL PRO CHEF DASHBOARD */
              <div className="space-y-8 animate-fade-in">
                
                {/* Header Welcome banner */}
                <div className="bg-gradient-to-r from-amber-500/10 via-[#c85a3c]/15 to-amber-500/10 border border-[#c85a3c]/30 rounded-3xl p-6 flex flex-col md:flex-row justify-between items-center gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-[#4d3d37] flex items-center gap-1.5">
                      👑 P18 Pro Chef Suite
                      <span className="bg-amber-550 text-amber-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-md border border-amber-300">Active</span>
                    </h2>
                    <p className="text-xs text-[#7a6e67] mt-1 font-semibold">
                      Welcome to your clinical-grade nutritional monitors and advanced culinary swap engine, Chef {currentUser}.
                    </p>
                  </div>
                  <div className="bg-[#c85a3c]/10 text-[#c85a3c] text-xs font-black py-2 px-4 rounded-xl border border-[#c85a3c]/25 uppercase tracking-wide">
                    👑 Premium Verified
                  </div>
                </div>

                {/* Dashboard grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Column: Weekly Nutrition Breakdown */}
                  <div className="col-span-1 lg:col-span-7 space-y-6">
                    
                    {/* Part 1: Goal Progress & Stats */}
                    <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h3 className="text-lg font-black text-[#4d3d37] flex items-center">
                            <BarChart2 className="h-5 w-5 text-[#c85a3c] mr-2" />
                            Weekly Nutrition Breakdown
                          </h3>
                          <p className="text-xs text-[#7a6e67]">Intake analytics for the active week.</p>
                        </div>
                        <div className="flex bg-[#f5ebe0] p-1 rounded-xl text-[10px] font-bold text-[#7a6e67]">
                          <span className="bg-white text-[#c85a3c] px-2 py-1 rounded-lg shadow-sm">This Week</span>
                        </div>
                      </div>

                      {/* Day Stats Cards & interactive selectors */}
                      <div className="grid grid-cols-7 gap-1 text-center mb-6">
                        {weeklyNutrition.map((item: any) => {
                          const isSelected = activeChartDay === item.day;
                          return (
                            <button
                              key={item.day}
                              onClick={() => setActiveChartDay(item.day)}
                              className={`p-2 rounded-2xl border transition-all cursor-pointer ${
                                isSelected
                                  ? "bg-[#c85a3c] border-[#c85a3c] text-white shadow-md scale-102"
                                  : "bg-[#fcfbf9] border-[#e3ded8] text-[#7a6e67] hover:border-[#c85a3c]/50"
                              }`}
                            >
                              <span className="block text-[9px] uppercase font-black tracking-wider">{item.day}</span>
                              <span className={`block text-xs font-extrabold mt-1 ${isSelected ? "text-white" : "text-[#4d3d37]"}`}>
                                {item.calories}
                              </span>
                              <span className="block text-[7px] opacity-80">kcal</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Calorie Bar Chart rendered beautifully in SVG */}
                      <div className="bg-[#faf6f0] p-5 rounded-2xl border border-[#ebdcd0] mb-6">
                        <div className="flex justify-between items-end mb-2">
                          <span className="text-[9px] uppercase font-black tracking-wide text-[#7a6e67]">Calorie Intake Trend (Daily Target: 2,000 kcal)</span>
                          <span className="text-xs font-black text-[#c85a3c]">{activeChartDay} total: {weeklyNutrition.find((x: any) => x.day === activeChartDay)?.calories} kcal</span>
                        </div>
                        
                        {/* Custom SVG Bar Chart */}
                        <div className="h-44 w-full flex items-end justify-between px-2 pt-4 border-b border-stone-300">
                          {weeklyNutrition.map((item: any) => {
                            const isSelected = activeChartDay === item.day;
                            const maxVal = 2500;
                            const heightPercent = Math.min(100, (item.calories / maxVal) * 100);
                            const targetPercent = (2000 / maxVal) * 100;
                            return (
                              <div key={item.day} className="flex-1 flex flex-col items-center group cursor-pointer" onClick={() => setActiveChartDay(item.day)}>
                                <div className="w-full max-w-[28px] bg-stone-200/50 rounded-t-lg h-32 relative overflow-hidden flex items-end">
                                  {/* Goal target line */}
                                  <div className="absolute left-0 right-0 border-t border-dashed border-stone-400" style={{ bottom: `${targetPercent}%` }}></div>
                                  
                                  {/* Filled Bar */}
                                  <div
                                    className={`w-full rounded-t-md transition-all duration-500 ${
                                      item.calories > 2000
                                        ? "bg-amber-500"
                                        : isSelected
                                        ? "bg-[#c85a3c]"
                                        : "bg-[#7a8a72]"
                                    }`}
                                    style={{ height: `${heightPercent}%` }}
                                  ></div>
                                </div>
                                <span className={`text-[9px] uppercase font-black mt-2 ${isSelected ? "text-[#c85a3c] font-black scale-105" : "text-stone-500"}`}>
                                  {item.day}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Selected Day Macronutrient Balance */}
                      <div className="border-t border-[#f5ebe0] pt-6">
                        <h4 className="text-xs uppercase font-black tracking-wider text-[#7a6e67] mb-4">
                          Macronutrient Breakdown for <span className="text-[#4d3d37] font-black">{activeChartDay}</span>
                        </h4>
                        
                        {(() => {
                          const dayData = weeklyNutrition.find((x: any) => x.day === activeChartDay) || { protein: 90, carbs: 180, fats: 60 };
                          const proteinCal = dayData.protein * 4;
                          const carbsCal = dayData.carbs * 4;
                          const fatsCal = dayData.fats * 9;
                          const totalCal = proteinCal + carbsCal + fatsCal || 1;
                          
                          const proteinPct = Math.round((proteinCal / totalCal) * 100);
                          const carbsPct = Math.round((carbsCal / totalCal) * 100);
                          const fatsPct = Math.round((fatsCal / totalCal) * 100);
                          
                          return (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div className="bg-[#ebeee6]/40 p-4 rounded-2xl border border-[#ebeee6]">
                                <span className="block text-[10px] uppercase font-bold text-[#7a8a72]">🥩 Protein Target</span>
                                <span className="text-xl font-black text-[#5c6e53] block mt-0.5">{dayData.protein}g</span>
                                <div className="w-full bg-stone-100 rounded-full h-1.5 mt-2.5 overflow-hidden">
                                  <div className="bg-[#7a8a72] h-1.5 rounded-full" style={{ width: `${Math.min(100, (dayData.protein / 120) * 100)}%` }}></div>
                                </div>
                                <span className="text-[9px] text-stone-500 font-semibold block mt-1.5">{proteinPct}% of total energy</span>
                              </div>

                              <div className="bg-[#fdf4eb] p-4 rounded-2xl border border-[#faecd8]">
                                <span className="block text-[10px] uppercase font-bold text-[#c85a3c]">🌾 Carbohydrates</span>
                                <span className="text-xl font-black text-[#c85a3c] block mt-0.5">{dayData.carbs}g</span>
                                <div className="w-full bg-stone-100 rounded-full h-1.5 mt-2.5 overflow-hidden">
                                  <div className="bg-[#c85a3c] h-1.5 rounded-full" style={{ width: `${Math.min(100, (dayData.carbs / 220) * 100)}%` }}></div>
                                </div>
                                <span className="text-[9px] text-stone-500 font-semibold block mt-1.5">{carbsPct}% of total energy</span>
                              </div>

                              <div className="bg-amber-500/5 p-4 rounded-2xl border border-amber-500/10">
                                <span className="block text-[10px] uppercase font-bold text-amber-700">🥑 Healthy Fats</span>
                                <span className="text-xl font-black text-amber-700 block mt-0.5">{dayData.fats}g</span>
                                <div className="w-full bg-stone-100 rounded-full h-1.5 mt-2.5 overflow-hidden">
                                  <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: `${Math.min(100, (dayData.fats / 70) * 100)}%` }}></div>
                                </div>
                                <span className="text-[9px] text-stone-500 font-semibold block mt-1.5">{fatsPct}% of total energy</span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Part 2: Quick Meal Logger */}
                    <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0]">
                      <h3 className="text-base font-black text-[#4d3d37] mb-1.5 flex items-center">
                        <PlusCircle className="h-5 w-5 text-[#7a8a72] mr-2" />
                        Log Meal to {activeChartDay}
                      </h3>
                      <p className="text-xs text-[#7a6e67] mb-5">Manually record macronutrient payloads to keep trackers accurate.</p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                        <button
                          type="button"
                          onClick={() => {
                            setLogMealName("Protein Whey Shake");
                            setLogMealCalories("250");
                            setLogMealProtein("30");
                            setLogMealCarbs("5");
                            setLogMealFats("2");
                          }}
                          className="bg-[#faf6f0] hover:bg-[#c85a3c]/10 p-2.5 rounded-xl border border-[#ebdcd0] text-[11px] font-bold text-[#4d3d37] transition-all text-center cursor-pointer"
                        >
                          🥤 Shake (+250 kcal)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLogMealName("Grilled Salmon Bowl");
                            setLogMealCalories("600");
                            setLogMealProtein("45");
                            setLogMealCarbs("40");
                            setLogMealFats("22");
                          }}
                          className="bg-[#faf6f0] hover:bg-[#c85a3c]/10 p-2.5 rounded-xl border border-[#ebdcd0] text-[11px] font-bold text-[#4d3d37] transition-all text-center cursor-pointer"
                        >
                          🐟 Salmon Bowl (+600)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLogMealName("Avocado Toast");
                            setLogMealCalories("350");
                            setLogMealProtein("12");
                            setLogMealCarbs("35");
                            setLogMealFats("18");
                          }}
                          className="bg-[#faf6f0] hover:bg-[#c85a3c]/10 p-2.5 rounded-xl border border-[#ebdcd0] text-[11px] font-bold text-[#4d3d37] transition-all text-center cursor-pointer"
                        >
                          🥑 Avo Toast (+350)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLogMealName("Greek Yogurt");
                            setLogMealCalories("200");
                            setLogMealProtein("15");
                            setLogMealCarbs("10");
                            setLogMealFats("4");
                          }}
                          className="bg-[#faf6f0] hover:bg-[#c85a3c]/10 p-2.5 rounded-xl border border-[#ebdcd0] text-[11px] font-bold text-[#4d3d37] transition-all text-center cursor-pointer"
                        >
                          🥣 Greek Yogurt (+200)
                        </button>
                      </div>

                      <form onSubmit={handleLogMeal} className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block text-[9px] uppercase font-bold text-[#7a6e67] mb-1">Meal Name</label>
                            <input
                              type="text"
                              value={logMealName}
                              onChange={(e) => setLogMealName(e.target.value)}
                              placeholder="e.g. Eggs and toast"
                              className="w-full text-xs p-2.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c]"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-bold text-[#7a6e67] mb-1">Cals (kcal)</label>
                            <input
                              type="number"
                              value={logMealCalories}
                              onChange={(e) => setLogMealCalories(e.target.value)}
                              className="w-full text-xs p-2.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c]"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-bold text-[#7a6e67] mb-1">Protein (g)</label>
                            <input
                              type="number"
                              value={logMealProtein}
                              onChange={(e) => setLogMealProtein(e.target.value)}
                              className="w-full text-xs p-2.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c]"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase font-bold text-[#7a6e67] mb-1">Carbs (g)</label>
                            <input
                              type="number"
                              value={logMealCarbs}
                              onChange={(e) => setLogMealCarbs(e.target.value)}
                              className="w-full text-xs p-2.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c]"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-[10px] text-[#7a6e67] font-semibold">Logged values are stored securely in local state.</span>
                          <button
                            type="submit"
                            className="bg-[#7a8a72] hover:bg-opacity-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-sm flex items-center space-x-1 cursor-pointer"
                          >
                            <span>Save to {activeChartDay}</span>
                          </button>
                        </div>
                      </form>

                      <AnimatePresence>
                        {logSuccess && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="p-3 bg-green-50 border border-green-200 text-green-700 font-bold text-xs rounded-xl mt-4 text-center"
                          >
                            ✓ Meal Payload logged successfully to {activeChartDay}!
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                  </div>

                  {/* Right Column: Advanced Ingredient Swap Suggestion */}
                  <div className="col-span-1 lg:col-span-5 space-y-6">
                    
                    <div className="bg-white rounded-3xl p-6 shadow-md border border-[#ebdcd0] relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-2 h-full bg-amber-500"></div>
                      
                      <div className="mb-6">
                        <h3 className="text-lg font-black text-[#4d3d37] flex items-center">
                          <Crown className="h-5 w-5 text-amber-500 fill-amber-500 mr-2" />
                          Gourmet Swap Engine
                        </h3>
                        <p className="text-xs text-[#7a6e67]">P18's advanced culinary chemistry replacement suggestor.</p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-black text-[#7a6e67] uppercase mb-1.5">Ingredient to Swap</label>
                          <select
                            value={selectedSwapIngredient}
                            onChange={(e) => {
                              setSelectedSwapIngredient(e.target.value);
                              // Auto adjust goals based on selection
                              if (e.target.value === "Wheat Flour (Gluten)") {
                                setSelectedSwapGoal("Gluten-Free");
                              } else if (e.target.value === "Salt / Sodium") {
                                setSelectedSwapGoal("Lower Sodium");
                              } else {
                                setSelectedSwapGoal("Lower Calories");
                              }
                            }}
                            className="w-full text-xs p-3.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                          >
                            <option value="Heavy Cream">🥛 Heavy Cream</option>
                            <option value="Butter">🧈 Butter</option>
                            <option value="White Sugar">🍭 White Sugar</option>
                            <option value="Whole Eggs">🥚 Whole Eggs</option>
                            <option value="Wheat Flour (Gluten)">🍞 Wheat Flour (Gluten)</option>
                            <option value="Salt / Sodium">🧂 Salt / Sodium</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-black text-[#7a6e67] uppercase mb-1.5">Target Culinary/Dietary Goal</label>
                          <select
                            value={selectedSwapGoal}
                            onChange={(e) => setSelectedSwapGoal(e.target.value)}
                            className="w-full text-xs p-3.5 bg-[#fcfbf9] border border-[#e3ded8] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                          >
                            {selectedSwapIngredient === "Wheat Flour (Gluten)" ? (
                              <>
                                <option value="Gluten-Free">🌾 Gluten-Free</option>
                                <option value="Low-Carb / Keto">🥑 Low-Carb / Keto</option>
                              </>
                            ) : selectedSwapIngredient === "Salt / Sodium" ? (
                              <option value="Lower Sodium">🍋 Lower Sodium</option>
                            ) : (
                              <>
                                <option value="Lower Calories">🍎 Lower Calories</option>
                                <option value="Vegan Alternative">🌱 Vegan Alternative</option>
                                <option value="Low-Carb / Keto">🥑 Low-Carb / Keto</option>
                              </>
                            )}
                          </select>
                        </div>

                        <button
                          onClick={handleGenerateSwap}
                          disabled={isSwapping}
                          className="w-full bg-[#4d3d37] hover:bg-[#3d302b] text-white py-3.5 rounded-2xl font-bold text-xs transition-all shadow flex items-center justify-center space-x-2 cursor-pointer"
                        >
                          {isSwapping ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Sparkles className="h-4 w-4 text-amber-400" />
                          )}
                          <span>{isSwapping ? "Consulting Culinary chemistry..." : "Analyze Premium Alternative"}</span>
                        </button>
                      </div>

                      {/* Swap suggestion display block */}
                      <AnimatePresence mode="wait">
                        {swapResult ? (
                          <motion.div
                            key={`${swapResult.ingredient}-${swapResult.goal}`}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="mt-6 border-t border-[#f5ebe0] pt-6 space-y-4"
                          >
                            <div className="bg-amber-500/5 rounded-2xl border border-amber-500/15 p-4 relative overflow-hidden">
                              <span className="text-[9px] uppercase font-bold text-amber-700 tracking-wide block mb-1">Recommended Alternative:</span>
                              <h4 className="text-sm font-black text-[#4d3d37]">{swapResult.alternative}</h4>
                              <div className="bg-[#7a8a72] text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-md absolute top-4 right-4">
                                {swapResult.savings}
                              </div>
                            </div>

                            <div className="bg-[#faf6f0] rounded-2xl p-4 border border-[#ebdcd0]">
                              <span className="text-[9px] uppercase font-bold text-[#7a6e67] tracking-wide block mb-1">Conversion Ratio:</span>
                              <p className="text-xs font-extrabold text-[#c85a3c]">{swapResult.ratio}</p>
                            </div>

                            <div className="space-y-1">
                              <span className="text-[9px] uppercase font-bold text-[#7a6e67] tracking-wide block">Culinary Chemistry & Textural Impact:</span>
                              <p className="text-xs text-[#4d3d37] leading-relaxed font-semibold bg-stone-50 p-3 rounded-xl border border-stone-100">
                                {swapResult.impact}
                              </p>
                            </div>
                          </motion.div>
                        ) : (
                          <div className="mt-6 border-t border-[#f5ebe0] pt-8 text-center text-[#a49a94]">
                            <HelpCircle className="h-10 w-10 mx-auto mb-2 opacity-40 text-[#7a6e67]" />
                            <p className="text-xs font-semibold">Select an ingredient and target goal above, then click Analyze.</p>
                          </div>
                        )}
                      </AnimatePresence>
                    </div>

                  </div>

                </div>

              </div>
            )}
          </div>
        )}

        {/* VIEW 6: PRICING COMPARISON TABLE TAB */}
        {activeTab === "pricing" && (
          <div className="col-span-1 lg:col-span-12 space-y-8 animate-fade-in">
            {/* Back to Kitchen Pantry exit link */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f5ebe0] pb-4 mb-2">
              <button
                onClick={() => {
                  setActiveTab("pantry");
                  setSelectedRecipe(null);
                }}
                className="flex items-center justify-center space-x-2 text-xs font-black text-white bg-[#c85a3c] hover:bg-[#b04a2f] border border-[#c85a3c] px-5 py-3 rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer w-full sm:w-auto hover:scale-[1.02] active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4 animate-pulse" />
                <span>Exit & Back to Pantry</span>
              </button>
              <div className="text-center sm:text-right">
                <span className="text-[10px] font-black text-[#7a6e67] uppercase tracking-wider block">
                  P18 Chef Pricing System
                </span>
              </div>
            </div>

            <div className="text-center max-w-2xl mx-auto mb-8">
              <h2 className="text-3xl font-black text-[#4d3d37] mb-2">Flexible Plans for Every Culinary Master</h2>
              <p className="text-xs text-[#7a6e67] leading-relaxed">
                Compare features below and unlock Chef P18's full potential. Whether you're a beginner home cook or an aspiring professional, we have the perfect plan for you.
              </p>
            </div>

            {/* Pricing Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Free Plan Card */}
              <div className="bg-white p-8 rounded-3xl border border-[#ebdcd0] relative shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[#7a6e67] text-[10px] font-black uppercase tracking-wider bg-stone-100 py-1 px-3 rounded-md">
                      Starter Plan
                    </span>
                    {!isPro && (
                      <span className="text-green-700 text-[10px] font-black uppercase tracking-wider bg-green-50 border border-green-200 py-1 px-2.5 rounded-md">
                        Active Plan
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-black text-[#4d3d37] mb-1">Kitchen Free</h3>
                  <p className="text-xs text-[#7a6e67] mb-6">Explore basic culinary tools and simple recipes.</p>
                  <div className="flex items-baseline space-x-1 mb-6">
                    <span className="text-4xl font-black text-[#4d3d37]">$0</span>
                    <span className="text-xs text-[#7a6e67]">/ month</span>
                  </div>

                  <ul className="space-y-3 text-xs text-[#7a6e67] font-medium border-t border-[#f5ebe0] pt-6">
                    <li className="flex items-center space-x-2">
                      <span className="text-green-600 font-bold">✓</span>
                      <span>3 AI Recipe searches per day</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-green-600 font-bold">✓</span>
                      <span>1 recipe fully visible per search</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-green-600 font-bold">✓</span>
                      <span>Max 3 custom published recipes</span>
                    </li>
                    <li className="flex items-center space-x-2 text-stone-300 line-through">
                      <span>✗</span>
                      <span>Advanced Ingredient Chemistry Swapping</span>
                    </li>
                    <li className="flex items-center space-x-2 text-stone-300 line-through">
                      <span>✗</span>
                      <span>7-Day Weekly Nutrition Planner</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8">
                  {!isPro ? (
                    <button
                      disabled
                      className="w-full bg-stone-100 text-stone-500 font-extrabold text-xs py-3.5 rounded-xl border border-stone-200 cursor-not-allowed text-center"
                    >
                      Currently Active
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        localStorage.removeItem(`p18_pro_${currentUser}`);
                        const existingUsers = JSON.parse(localStorage.getItem("p18_users") || "[]");
                        const updated = existingUsers.map((u: any) => {
                          if (u.username.toLowerCase() === currentUser?.toLowerCase()) {
                            return { ...u, plan: "free" };
                          }
                          return u;
                        });
                        localStorage.setItem("p18_users", JSON.stringify(updated));
                        setIsPro(false);
                      }}
                      className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-extrabold text-xs py-3.5 rounded-xl border border-stone-200 transition-all text-center"
                    >
                      Switch to Free Plan
                    </button>
                  )}
                </div>
              </div>

              {/* Pro Plan Card */}
              <div className="bg-white p-8 rounded-3xl border-2 border-[#c85a3c] relative shadow-md flex flex-col justify-between">
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#c85a3c] text-white text-[10px] font-black uppercase tracking-wider py-1 px-4 rounded-full shadow">
                  Recommended Plan
                </div>
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-amber-600 text-[10px] font-black uppercase tracking-wider bg-amber-50 border border-amber-200 py-1 px-3 rounded-md">
                      Professional
                    </span>
                    {isPro && (
                      <span className="text-green-700 text-[10px] font-black uppercase tracking-wider bg-green-50 border border-green-200 py-1 px-2.5 rounded-md">
                        Active Plan
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-black text-[#4d3d37] mb-1">Pro Chef</h3>
                  <p className="text-xs text-[#7a6e67] mb-6">Unlock the full power of culinary intelligence.</p>
                  <div className="flex items-baseline space-x-1 mb-6">
                    <span className="text-4xl font-black text-[#c85a3c]">$8</span>
                    <span className="text-xs text-[#7a6e67]">/ month</span>
                  </div>

                  <ul className="space-y-3 text-xs text-[#7a6e67] font-medium border-t border-[#f5ebe0] pt-6">
                    <li className="flex items-center space-x-2">
                      <span className="text-amber-500 font-bold">✓</span>
                      <span className="text-[#4d3d37] font-bold">Unlimited daily AI searches</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-amber-500 font-bold">✓</span>
                      <span className="text-[#4d3d37] font-bold">Unlock all 3 recipe search suggestions</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-amber-500 font-bold">✓</span>
                      <span className="text-[#4d3d37] font-bold">Unlimited custom cookbook uploads</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-amber-500 font-bold">✓</span>
                      <span className="text-[#4d3d37] font-bold">Advanced Ingredient Chemistry Swapping</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="text-amber-500 font-bold">✓</span>
                      <span className="text-[#4d3d37] font-bold">7-Day Weekly Nutrition Planner</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8">
                  {isPro ? (
                    <button
                      disabled
                      className="w-full bg-[#ebeee6] text-[#5c6e53] border border-[#7a8a72]/25 font-extrabold text-xs py-3.5 rounded-xl cursor-default text-center"
                    >
                      ✓ Pro Membership Active
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowProModal(true)}
                      className="w-full bg-[#c85a3c] hover:bg-opacity-95 text-white font-extrabold text-xs py-3.5 rounded-xl transition-all shadow-md text-center"
                    >
                      Upgrade to Pro Chef Now
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Plan Comparison Table */}
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-[#ebdcd0] max-w-4xl mx-auto overflow-hidden">
              <h3 className="text-lg font-bold text-[#4d3d37] mb-6 flex items-center">
                <Sliders className="h-5 w-5 text-[#c85a3c] mr-2" />
                Comprehensive Feature Comparison
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#7a6e67]">
                  <thead>
                    <tr className="border-b border-[#f5ebe0] text-[10px] uppercase font-bold tracking-wider text-[#4d3d37]">
                      <th className="py-4 font-black">Feature</th>
                      <th className="py-4 font-black text-center">Kitchen Free</th>
                      <th className="py-4 font-black text-center text-[#c85a3c]">Pro Chef ($8)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f5ebe0]">
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Daily AI Searches</td>
                      <td className="py-4 text-center font-medium">3 Searches / day</td>
                      <td className="py-4 text-center font-extrabold text-green-700">Unlimited</td>
                    </tr>
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Search Results Visible</td>
                      <td className="py-4 text-center font-medium">1 Recipe fully shown</td>
                      <td className="py-4 text-center font-extrabold text-green-700">All 3 suggestions revealed</td>
                    </tr>
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Custom Recipe Publishing</td>
                      <td className="py-4 text-center font-medium">Max 3 recipes</td>
                      <td className="py-4 text-center font-extrabold text-green-700">Unlimited</td>
                    </tr>
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Ingredient Swapping Engine</td>
                      <td className="py-4 text-center font-medium">Basic ingredient ideas</td>
                      <td className="py-4 text-center font-extrabold text-green-700">Advanced Culinary Chemistry</td>
                    </tr>
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Weekly Nutrition Planner</td>
                      <td className="py-4 text-center font-medium">Locked</td>
                      <td className="py-4 text-center font-extrabold text-green-700">7-Day Macro Tracker</td>
                    </tr>
                    <tr>
                      <td className="py-4 font-bold text-[#4d3d37]">Personalized Taste Alignment</td>
                      <td className="py-4 text-center font-medium">Basic filtering</td>
                      <td className="py-4 text-center font-extrabold text-green-700">Continuous Neural Mapping</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Exit Button for better mobile UX */}
            <div className="flex justify-center pt-4 pb-8 max-w-4xl mx-auto px-4">
              <button
                onClick={() => {
                  setActiveTab("pantry");
                  setSelectedRecipe(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center justify-center space-x-2.5 text-sm font-black text-[#c85a3c] hover:text-white bg-white hover:bg-[#c85a3c] border-2 border-[#c85a3c] px-8 py-4 rounded-2xl shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer w-full sm:w-auto hover:scale-[1.02] active:scale-[0.98]"
              >
                <ArrowLeft className="h-4 w-4 animate-pulse" />
                <span>Exit & Return to Kitchen Pantry</span>
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Footer copyright */}
      <footer className="bg-white border-t border-[#ebdcd0] py-6 text-center mt-12">
        <p className="text-xs text-[#7a6e67]">&copy; 2026 P18 AI Cooking Studio. All culinary rights reserved.</p>
      </footer>

      {/* OVERLAY MODAL 1: PRO CHEF UPGRADE PAYWALL */}
      <AnimatePresence>
        {showProModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4d3d37]/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] shadow-2xl border border-[#ebdcd0] w-full max-w-2xl overflow-hidden relative"
            >
              <button
                onClick={() => {
                  setShowProModal(false);
                  setPaymentStatus("idle");
                  setPaymentError("");
                }}
                className="absolute top-6 right-6 p-1.5 rounded-full bg-stone-100 hover:bg-[#c85a3c]/10 text-stone-400 hover:text-[#c85a3c] transition-all"
              >
                <X className="h-5 w-5" />
              </button>

              {paymentStatus === "success" ? (
                /* SUCCESS CONGRATULATIONS PANEL */
                <div className="p-10 text-center flex flex-col items-center justify-center space-y-6">
                  <div className="bg-amber-100 p-5 rounded-full text-amber-600 animate-bounce">
                    <Sparkles className="h-12 w-12" />
                  </div>
                  <h3 className="text-3xl font-black text-[#4d3d37]">Congratulations, Chef! 👑</h3>
                  <p className="text-sm text-[#7a6e67] max-w-md mx-auto leading-relaxed">
                    You are now officially a **P18 Pro Chef**! Your account has lifetime access to unlimited AI recipe creations, exclusive Michelin-star craving styles, and unlimited custom cookbook entries.
                  </p>
                  <div className="bg-[#ebeee6] text-[#5c6e53] text-xs font-bold px-4 py-2 rounded-xl border border-[#7a8a72]/30 uppercase tracking-wider">
                    🎉 Premium Status: Fully Activated
                  </div>
                  <button
                    onClick={() => {
                      setShowProModal(false);
                      setPaymentStatus("idle");
                    }}
                    className="bg-[#c85a3c] hover:bg-opacity-95 text-white font-extrabold text-sm px-8 py-3.5 rounded-2xl shadow-lg shadow-[#c85a3c]/20 transition-all"
                  >
                    Start Cooking Gourmet ➜
                  </button>
                </div>
              ) : (
                /* PAYWALL CHECKOUT FORM */
                <div className="grid grid-cols-1 md:grid-cols-12">
                  
                  {/* Left Column: Premium Value Pitch */}
                  <div className="md:col-span-5 bg-[#faf6f0] p-8 flex flex-col justify-between border-r border-[#ebdcd0]">
                    <div>
                      <div className="bg-[#c85a3c] text-white p-2.5 rounded-xl inline-flex items-center justify-center shadow mb-4">
                        <ChefHat className="h-6 w-6" />
                      </div>
                      <h4 className="text-xl font-black text-[#4d3d37]">P18 Pro Chef</h4>
                      <p className="text-[11px] text-[#7a6e67] mt-1">Unlock your absolute culinary potential with premium AI features.</p>
                      
                      <div className="mt-6 space-y-4">
                        <div className="flex items-start space-x-2.5">
                          <Check className="h-4 w-4 text-[#7a8a72] shrink-0 mt-0.5" />
                          <p className="text-xs text-stone-700 leading-normal">
                            <span className="font-bold block">Unlimited AI Recipes</span> Banish the 3-generation cap forever.
                          </p>
                        </div>
                        <div className="flex items-start space-x-2.5">
                          <Check className="h-4 w-4 text-[#7a8a72] shrink-0 mt-0.5" />
                          <p className="text-xs text-stone-700 leading-normal">
                            <span className="font-bold block">Exclusive Cravings</span> Access Michelin-Star Plating & Molecular Gastronomy.
                          </p>
                        </div>
                        <div className="flex items-start space-x-2.5">
                          <Check className="h-4 w-4 text-[#7a8a72] shrink-0 mt-0.5" />
                          <p className="text-xs text-stone-700 leading-normal">
                            <span className="font-bold block">Unlimited Custom Entries</span> Save infinite family secret recipes.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#ebdcd0] text-center">
                      <span className="text-[10px] uppercase font-black tracking-widest text-[#7a6e67] block">One-time payment</span>
                      <span className="text-3xl font-black text-[#c85a3c] block mt-1">$8.00 <span className="text-xs font-semibold text-stone-500">USD</span></span>
                      <span className="text-[9px] text-[#7a8a72] font-semibold mt-1 block">Lifetime access & updates</span>
                    </div>
                  </div>

                  {/* Right Column: Payment Form */}
                  <div className="md:col-span-7 p-8 flex flex-col justify-center">
                    <h4 className="text-base font-bold text-[#4d3d37] mb-1">Gourmet Secured Checkout</h4>
                    <p className="text-xs text-[#7a6e67] mb-5">Fill in your payment credentials to complete authorization.</p>

                    <form onSubmit={handleCompletePayment} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Cardholder Name</label>
                        <input
                          type="text"
                          required
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder="Chef Paul Bocuse"
                          disabled={paymentStatus === "loading"}
                          className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Card Number</label>
                        <input
                          type="text"
                          required
                          value={cardNumber}
                          onChange={(e) => {
                            // Quick format with spaces
                            const val = e.target.value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
                            const matches = val.match(/\d{4,16}/g);
                            const match = (matches && matches[0]) || "";
                            const parts = [];
                            for (let i = 0, len = match.length; i < len; i += 4) {
                              parts.push(match.substring(i, i + 4));
                            }
                            setCardNumber(parts.length > 0 ? parts.join(" ") : val);
                          }}
                          placeholder="4111 2222 3333 4444"
                          maxLength={19}
                          disabled={paymentStatus === "loading"}
                          className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Expiration Date</label>
                          <input
                            type="text"
                            required
                            value={cardExpiry}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, "");
                              if (val.length >= 2) {
                                setCardExpiry(`${val.slice(0, 2)}/${val.slice(2, 4)}`);
                              } else {
                                setCardExpiry(val);
                              }
                            }}
                            placeholder="MM/YY"
                            maxLength={5}
                            disabled={paymentStatus === "loading"}
                            className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">CVC / CVV</label>
                          <input
                            type="password"
                            required
                            value={cardCVC}
                            onChange={(e) => setCardCVC(e.target.value.replace(/[^0-9]/g, ""))}
                            placeholder="•••"
                            maxLength={4}
                            disabled={paymentStatus === "loading"}
                            className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-center text-[#4d3d37]"
                          />
                        </div>
                      </div>

                      {paymentError && (
                        <p className="text-[11px] font-bold text-red-500 mt-1">⚠️ {paymentError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={paymentStatus === "loading"}
                        className="w-full bg-[#c85a3c] text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-md hover:bg-opacity-95 active:scale-98 disabled:opacity-50 flex items-center justify-center space-x-2"
                      >
                        {paymentStatus === "loading" ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            <span>Processing Secure Payment...</span>
                          </>
                        ) : (
                          <>
                            <span>Complete secure pay of $8.00</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* OVERLAY MODAL 2: ADD CUSTOM RECIPE */}
      <AnimatePresence>
        {showCustomRecipeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4d3d37]/60 backdrop-blur-sm overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[32px] shadow-2xl border border-[#ebdcd0] w-full max-w-xl overflow-hidden relative p-8 max-h-[90vh] flex flex-col justify-between"
            >
              <button
                onClick={() => setShowCustomRecipeModal(false)}
                className="absolute top-6 right-6 p-1.5 rounded-full bg-stone-100 hover:bg-red-500/10 text-stone-400 hover:text-red-500 transition-all"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="mb-4">
                <h3 className="text-xl font-black text-[#4d3d37] flex items-center">
                  <Utensils className="h-5 w-5 text-[#7a8a72] mr-2" />
                  Create Your Custom Masterpiece
                </h3>
                <p className="text-xs text-[#7a6e67]">Add your hand-made or family secret dishes to your personal cookbook.</p>
              </div>

              <form onSubmit={handleSaveCustomRecipe} className="space-y-4 flex-1 overflow-y-auto pr-1 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Recipe / Dish Name</label>
                    <input
                      type="text"
                      required
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Traditional Nigerian Jollof Rice"
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Short Description</label>
                    <input
                      type="text"
                      value={customDesc}
                      onChange={(e) => setCustomDesc(e.target.value)}
                      placeholder="e.g. Smoky party rice with traditional tomato and red pepper base."
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Prep Time (mins)</label>
                    <input
                      type="text"
                      value={customPrep}
                      onChange={(e) => setCustomPrep(e.target.value)}
                      placeholder="e.g. 15 mins"
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Cook Time (mins)</label>
                    <input
                      type="text"
                      value={customCook}
                      onChange={(e) => setCustomCook(e.target.value)}
                      placeholder="e.g. 40 mins"
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">Calories (kcal)</label>
                    <input
                      type="number"
                      value={customCals}
                      onChange={(e) => setCustomCals(Number(e.target.value))}
                      placeholder="350"
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">
                      Ingredients (One per line)
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={customIngs}
                      onChange={(e) => setCustomIngs(e.target.value)}
                      placeholder="e.g.&#10;3 cups Long Grain Rice&#10;4 large Red Bell Peppers&#10;1 tablespoon Curry Powder&#10;2 bay leaves"
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37] font-mono"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-[#7a6e67] uppercase tracking-wider mb-1">
                      Cooking Instructions (One step per line)
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={customInst}
                      onChange={(e) => setCustomInst(e.target.value)}
                      placeholder="e.g.&#10;Blend tomatoes, peppers, and onions into a smooth puree.&#10;Fry onions and tomato paste in oil until deep red.&#10;Pour in meat stock and spiced puree, then simmer.&#10;Stir in rinsed long-grain rice, seal, and steam."
                      className="w-full bg-[#fcfbf9] border border-[#e3ded8] rounded-xl py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#c85a3c] text-[#4d3d37]"
                    />
                  </div>
                </div>

                <div className="pt-4 flex space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowCustomRecipeModal(false)}
                    className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs py-3 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#c85a3c] hover:bg-opacity-95 text-white font-extrabold text-xs py-3 rounded-xl transition-all shadow-md"
                  >
                    Save Masterpiece to Cookbook
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
