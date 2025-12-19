# VIBD Design System

A comprehensive design system inspired by Bloom's clean, modern aesthetic. Built for creating delightful and consistent user interfaces across the VIBD platform.

## 🎨 Philosophy

The VIBD design system embraces:
- **Simplicity**: Clean, uncluttered interfaces
- **Delight**: Subtle animations and beautiful gradients
- **Consistency**: Uniform spacing, typography, and color usage
- **Accessibility**: Proper contrast ratios and semantic markup

## 🚀 Quick Start

```tsx
import {
  BloomIcon,
  ChatInput,
  CodeEditor,
  PreviewFrame,
  ProjectToolbar,
  theme,
} from '@/lib/design-system'

function MyComponent() {
  return (
    <div>
      <BloomIcon size="lg" />
      <h1>Good evening</h1>
      <p>What do you want to create?</p>
      <ChatInput placeholder="Ask VIBD..." />
      <ProjectToolbar onDeploy={() => console.log('Deploy')} />
    </div>
  )
}
```

## 🎯 Core Components

### Active Components (Currently in Use)

#### Bloom Icon
The signature VIBD component with gradient background and blur effect.

#### Chat Input
Specialized input for conversational interfaces with attachment and send buttons.

#### Code Editor
Full-featured code editor with:
- Syntax highlighting for multiple languages
- Line numbers
- Copy, download, and fullscreen controls
- Language badges with VibdBadge (bloom variant)
- Read-only and editable modes
- Auto-sizing textarea

#### Preview Frame
Browser-like preview component with:
- Device responsive testing (mobile, tablet, desktop)
- Browser controls (back, forward, refresh)
- Loading states with progress
- External link opening
- URL bar display
- Background matches main component (#F9FAFB)

#### Project Toolbar
Development toolbar with:
- Reload, Screenshot, Download buttons
- Fork and Share actions
- Deploy button with pink gradient (bloom effect)
- Consistent spacing and styling

#### File Explorer
Interactive file tree with:
- Folder expansion/collapse
- File type icons and language detection
- Search functionality
- Context menu with actions
- Create, rename, delete operations

### Enhanced Components (Available but not actively used)

#### VIBD Avatar
Avatar component with bloom variants - available but keeping standard Avatar for current implementation.

#### VIBD Badge
Badge component with bloom variant - actively used in CodeEditor for language tags.

### Removed Components
The following components have been cleaned up from the design system:
- ChatMessage (replaced with custom implementation)
- StatusIndicator (not needed in current design)
- ProgressBar & CircularProgress (replaced with simpler loading states)
- VibdButton & VibdInput (using standard shadcn/ui Button/Input instead)

## 🎨 Color Palette

### Primary (Bloom Pink)
- `50`: #fff0f6 (lightest)
- `500`: #ff006e (brand)
- `900`: #66003a (darkest)

### Neutrals & Layout Colors
- `50`: #f9fafb (main content background)
- `500`: #6b7280 (text)
- `900`: #111827 (headings)

### VIBD Layout Specific Colors
- **Sidebar Background**: #ECEDEF
- **Main Content Background**: #F9FAFB
- **Project Component Background**: #E0E1E4
- **Divider Line Color**: #D1D5DB
- **Chat/Content Background**: #FFF
- **Bloom/Primary Color**: #ff006e (pink gradient)

## 📏 Spacing Scale

Based on 0.25rem (4px) increments:
- `1`: 0.25rem (4px)
- `4`: 1rem (16px)
- `8`: 2rem (32px)
- `16`: 4rem (64px)

## ✨ Special Features

### Bloom Effect
Custom gradient with blur for that signature "glow" effect.

### Responsive Design
All components work seamlessly across mobile and desktop.

### TypeScript Support
Fully typed components with IntelliSense support.

## 📖 Documentation

Visit `/design-system` in your development environment to see all components in action with live examples and code snippets.

## 🏗️ Architecture

```
lib/design-system/
├── tokens.ts          # Design tokens (colors, spacing, etc.)
├── theme.ts           # Theme configuration
├── index.ts           # Main exports
└── README.md          # This file

components/ui/
├── bloom-icon.tsx     # Bloom icon component (core)
├── chat-input.tsx     # Chat input component (core)
├── code-editor.tsx    # Code editor component (core)
├── preview-frame.tsx  # Preview frame component (core)
├── project-toolbar.tsx # Project toolbar component (core)
├── file-explorer.tsx  # File explorer component (core)
├── vibd-avatar.tsx    # Avatar component (enhanced, available)
└── vibd-badge.tsx     # Badge component (enhanced, used in CodeEditor)
```

## 🎭 Usage Patterns

### Bloom Dashboard Pattern (Updated)
```tsx
<div className="h-screen bg-gray-50 flex">
  {/* Seamless Sidebar */}
  <div className="w-80 bg-gray-50 flex-shrink-0">
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 bg-black rounded-lg flex items-center justify-center">
          <div className="w-4 h-4 bg-white rounded-sm"></div>
        </div>
        <span className="text-lg font-medium">VIBD</span>
      </div>
      <VibdButton className="w-full" rounded="full">
        <Plus className="h-4 w-4 mr-2" />
        New App
      </VibdButton>
    </div>
  </div>

  {/* Curved Main Content */}
  <div className="flex-1 bg-white rounded-l-3xl ml-2 my-4 shadow-sm flex flex-col">
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="text-center">
        <BloomIcon size="lg" />
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Good evening</h1>
        <p className="text-xl text-gray-500 mb-6">What do you want to create?</p>
        <ChatInput placeholder="Ask VIBD..." />
      </div>
    </div>
  </div>
</div>
```

#### Key Layout Principles:
- **Seamless Integration**: Sidebar uses `bg-gray-50` to blend with background
- **Curved Separation**: Main content uses `rounded-l-3xl` for elegant curves
- **Floating Effect**: `ml-2 my-4` creates spacing and floating appearance
- **Clean Hierarchy**: White main area stands out against gray environment

### Template Button Grid
```tsx
<div className="flex flex-wrap justify-center gap-3">
  {templates.map(template => (
    <VibdButton variant="secondary" rounded="full">
      <template.icon className="h-4 w-4" />
      {template.label}
    </VibdButton>
  ))}
</div>
```

## 🔧 Customization

The design system is built with CSS-in-JS using class-variance-authority for easy customization and extension.

```tsx
// Extend button variants
const customButtonVariants = cva(
  buttonVariants(), // Base styles
  {
    variants: {
      variant: {
        ...buttonVariants.variants.variant,
        custom: 'bg-purple-500 text-white',
      }
    }
  }
)
```

---

Built with ❤️ for the VIBD platform