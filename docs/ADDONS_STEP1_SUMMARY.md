# Phase 2, Step 2.1: Add "Buy Credits" Button

**Date:** November 20, 2025
**Status:** ✅ Code Updated - Ready for Testing

---

## 📝 What Changed

### **File Modified:**
`components/layout/AppSidebar.tsx`

### **Lines of Code:**
- **Added:** 31 lines total
  - Imports: 2 lines (Zap icon, useState)
  - State: 1 line (modal state)
  - Button: 10 lines
  - Placeholder modal: 18 lines

---

## 🔄 Functionality Changes

### **BEFORE:**
```
Sidebar Footer:
- Credits display (number only)
- User info with avatar
- Upgrade button (free tier only)
```

### **AFTER:**
```
Sidebar Footer:
- Credits display (number only)
- "Buy Credits" button (NEW) ⚡
- User info with avatar
- Upgrade button (free tier only)
```

### **What Happens When User Clicks "Buy Credits":**
1. Modal opens with placeholder message
2. User sees: "Credit packs coming soon!"
3. User can close modal

---

## 🎨 UI Changes

### **New Button:**
- **Location:** Below credits display, above user info
- **Icon:** Lightning bolt (Zap) ⚡
- **Text:** "Buy Credits"
- **Style:** Outline button (matches sidebar aesthetic)
- **Size:** Small (text-xs)
- **Behavior:** Opens modal when clicked

### **Visual Hierarchy:**
```
┌─────────────────┐
│ Credits: 55     │
│                 │
│ [⚡ Buy Credits]│  ← NEW
│                 │
│ 👤 User Name    │
│    Free Plan    │
│                 │
│ [✨ Upgrade]    │  ← Existing (free only)
└─────────────────┘
```

---

## 🧪 Testing Instructions

### **Visual Test:**

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Navigate to:** `http://localhost:3000/dashboard`

3. **Check sidebar:**
   - Should see "Buy Credits" button below credit count
   - Button should have lightning bolt icon
   - Button should be full width
   - Button should have outline style

4. **Click "Buy Credits" button:**
   - Modal should open
   - Modal should say "Credit packs coming soon!"
   - Click outside modal or "Close" button → Modal closes

5. **Test on different themes:**
   - Light mode: Button should be visible
   - Dark mode: Button should be visible

---

## ✅ What to Check

### **1. Visual Appearance:**
- [ ] "Buy Credits" button appears below credits display
- [ ] Button has lightning bolt icon (⚡)
- [ ] Button is full width
- [ ] Button has outline style (not solid)
- [ ] Button is visible in both light and dark mode

### **2. Button Behavior:**
- [ ] Clicking button opens modal
- [ ] Modal has "Buy Credits" title
- [ ] Modal has placeholder text
- [ ] Clicking "Close" closes modal
- [ ] Clicking outside modal closes it
- [ ] Modal is centered on screen

### **3. No Regressions:**
- [ ] Credits still display correctly
- [ ] User info still shows
- [ ] Upgrade button still works (free tier)
- [ ] Sidebar still toggles open/closed
- [ ] No console errors

---

## 🎯 Success Criteria

This step is complete when:

- ✅ "Buy Credits" button visible in sidebar
- ✅ Button has lightning icon
- ✅ Clicking button opens placeholder modal
- ✅ Modal can be closed
- ✅ No existing functionality broken
- ✅ No console errors
- ✅ Works in light and dark mode

---

## 📸 Expected Visual Result

**Sidebar (collapsed view):**
```
Credits              55
[⚡ Buy Credits      ]
```

**Modal (when opened):**
```
╔══════════════════════════╗
║  Buy Credits          X  ║
║                          ║
║  Credit packs coming     ║
║  soon! This will allow   ║
║  you to purchase...      ║
║                          ║
║  [      Close      ]     ║
╚══════════════════════════╝
```

---

## 🚨 Potential Issues

### **Issue 1: Button not visible**
- **Check:** Sidebar is open (toggle with hamburger icon)
- **Check:** Browser zoom level (should be 100%)
- **Check:** Dark mode vs light mode

### **Issue 2: Modal not opening**
- **Check:** Console for errors
- **Check:** onClick handler is attached
- **Fix:** Hard refresh (Cmd+Shift+R)

### **Issue 3: Styling looks wrong**
- **Check:** Tailwind classes applied correctly
- **Check:** Dark mode variant classes present
- **Fix:** Restart dev server

---

## 📋 Next Steps

Once you confirm this step works:

1. ✅ "Buy Credits" button visible
2. ✅ Modal opens/closes correctly
3. Move to **Step 2.2: Create Full Buy Credits Modal** (with actual credit packs)

---

**This is a placeholder step!** The modal just shows "coming soon" text. In the next step, we'll replace it with actual credit pack options and Stripe checkout integration.

---

**Ready for Testing!** 🚀

Please check:
1. Does the button appear?
2. Does the modal open/close?
3. Any console errors?

Let me know the results and I'll proceed to Step 2.2!
