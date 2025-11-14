# Design Guidelines: Sistema de Gestão de Fisioterapia

## Design Approach: Material Design System

**Rationale**: This is a utility-focused, information-dense clinical management system requiring clarity, efficiency, and professional aesthetics. Material Design provides excellent patterns for healthcare applications with strong data visualization and form handling.

**Reference Products**: Inspired by Notion (organization), Linear (clean data presentation), and clinical software like Practice Fusion.

## Core Design Principles

1. **Clinical Clarity**: Information hierarchy prioritizes patient safety and data accuracy
2. **Efficient Workflows**: Minimize clicks for common tasks (scheduling, accessing patient files)
3. **Professional Trust**: Clean, medical-grade aesthetic that inspires confidence
4. **Scannable Data**: High-density information organized for quick comprehension

## Typography

**Font Stack**:
- Primary: Inter (400, 500, 600, 700) via Google Fonts
- Monospace: JetBrains Mono for patient IDs, timestamps

**Hierarchy**:
- Page Headers: text-3xl font-semibold (patient names, section titles)
- Section Headers: text-xl font-semibold
- Card Titles: text-lg font-medium
- Body Text: text-base font-normal (clinical notes, descriptions)
- Labels: text-sm font-medium uppercase tracking-wide
- Metadata: text-sm (timestamps, status indicators)
- Small Print: text-xs (auxiliary information)

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 6, 8, 12, 16** (e.g., p-4, gap-6, mb-8, py-12)

**Grid Structure**:
- Main Layout: Sidebar (256px fixed) + Main Content Area (flex-1)
- Dashboard Cards: 3-column grid on desktop (grid-cols-3), 2-col tablet, 1-col mobile
- Patient List: Single column with card rows
- Patient Detail: 2-column layout (70% main info, 30% sidebar for quick actions)

**Container Widths**:
- Main content: max-w-7xl mx-auto px-6
- Forms: max-w-2xl for optimal input width
- Modals: max-w-4xl for patient details/editing

## Component Library

### Navigation
**Sidebar Navigation** (Fixed Left):
- Logo/Practice name at top (py-6)
- Main sections: Dashboard, Pacientes, Agenda, Relatórios
- Icons from Heroicons (outline style)
- Active state: filled background with subtle accent
- Logout/settings at bottom

### Dashboard Components

**Stat Cards** (grid-cols-3):
- Consultas Hoje: Count + trend indicator
- Próximas 24h: Count + list preview
- Pacientes Ativos: Total count
- Each card: p-6, rounded-lg, subtle shadow

**Today's Schedule Widget**:
- Timeline view showing appointments
- Time slots on left, patient names + quick actions on right
- Color-coded by appointment type (consulta, retorno, avaliação)

**Recent Activity Feed**:
- List of recent patient updates, comments added, files uploaded
- Timestamp + user who made change
- Clickable to jump to patient record

### Patient Management

**Patient List View**:
- Searchable/filterable table
- Columns: Name, Last Visit, Next Appointment, Status, Quick Actions
- Row hover reveals additional actions
- Pagination at bottom

**Patient Card** (Detail View):
- Header: Patient photo (avatar), name, age, contact, patient ID
- Tabs: Informações, Histórico de Consultas, Ficheiros, Comentários
- Quick action buttons: Agendar Consulta, Adicionar Comentário, Upload Ficheiro

**Information Tab**:
- 2-column form layout for patient data
- Sections: Dados Pessoais, Contacto, Informação Clínica, Notas Gerais
- Edit mode toggles entire section

**Appointment History Tab**:
- Timeline view (vertical) of all consultations
- Each entry: date, type, duration, therapist notes (expandable)
- Add new consultation button at top

**Files Tab**:
- Grid view of uploaded files (2-3 columns)
- File cards show: thumbnail/icon, name, date uploaded, size
- Upload area: drag-drop zone at top with browse button
- File categories: Exames, Documentos, Imagens, Outros

**Comments Tab**:
- Threaded comment view (most recent first)
- Each comment: avatar, therapist name, timestamp, comment text
- Rich text input for new comments at top
- Support for @mentions of other therapists

### Scheduling System

**Calendar View**:
- Week view as primary (with month/day toggles)
- Time slots: 30-minute intervals from 8:00-20:00
- Drag-to-create appointment
- Color coding by appointment type
- Patient name + contact visible on hover

**Appointment Modal**:
- Patient selection (searchable dropdown)
- Date/time picker
- Appointment type dropdown
- Duration selector
- Notes textarea
- Create/Update/Cancel actions

### Forms & Inputs

**Standard Inputs**:
- Labels above inputs (text-sm font-medium mb-2)
- Input fields: p-3, rounded-md, border
- Focus state: ring with accent outline
- Helper text below (text-xs)
- Required fields marked with asterisk

**Buttons**:
- Primary: solid fill, medium weight text, px-6 py-3, rounded-md
- Secondary: outline style with same padding
- Tertiary: text-only with hover background
- Danger: red variant for delete/archive actions
- Icon buttons: p-2, rounded for quick actions

**Dropdowns & Selects**:
- Custom styled using Headless UI patterns
- Search functionality for patient selection
- Multi-select for tags/categories

### Data Display

**Tables**:
- Striped rows for better scanning
- Sticky header on scroll
- Sortable columns (click header)
- Compact mode option (toggle density)

**Status Badges**:
- Rounded-full px-3 py-1 text-sm
- Agendada, Confirmada, Concluída, Cancelada, Faltou
- Semantic styling (not relying on color alone - include icons)

**Empty States**:
- Centered content with icon, heading, description, CTA
- Helpful next steps for first-time users

### Overlays

**Modals**:
- Backdrop with backdrop-blur-sm
- Modal: max-w-2xl to max-w-4xl based on content
- Header with title + close button
- Scrollable body (max-h-[80vh])
- Sticky footer with actions

**Toasts/Notifications**:
- Top-right positioning
- Success, error, warning, info variants
- Auto-dismiss after 5s with manual close option
- Icon + message + optional action button

## Animations

**Minimal Motion**:
- Page transitions: simple fade (200ms)
- Dropdown menus: slide down (150ms)
- Modal appearance: fade + scale (200ms)
- Hover states: instant (no transition on hover)
- Loading states: subtle spinner, no skeleton screens

## Images

**No Hero Section**: This is an internal management tool - no marketing imagery needed.

**Functional Images**:
- Patient avatars: circular, 40px (lists), 80px (detail view), 120px (profile header)
- Placeholder avatars with initials for patients without photos
- File thumbnails: 120px square previews for images, generic icons for documents
- Empty state illustrations: simple line art icons (not photos)

## Accessibility

- Keyboard navigation throughout (tab order, shortcuts for common actions)
- Focus indicators on all interactive elements
- ARIA labels for icon-only buttons
- Sufficient contrast ratios (WCAG AA minimum)
- Form validation with clear error messages
- Screen reader announcements for dynamic content updates