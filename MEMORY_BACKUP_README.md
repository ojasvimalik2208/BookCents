# Professional Services Dashboard - Memory Backup

## Project Overview
A comprehensive professional services dashboard that connects clients with professionals for property, tax, legal, and investment services.

## User Roles & Permissions

### 1. Clients
- **Purpose**: Request and track professional services
- **Services Available**:
  - Property sale/purchase assistance (brochures, legal help)
  - Tax filing via Chartered Accountants (CAs)
  - Legal consulting and document verification
  - Investment and tax saving advice
- **Key Features**:
  - Can have multiple tasks simultaneously
  - Cannot see professional personal details (privacy layer)
  - Track task progress through defined stages
  - Upload/download documents per task
  - Comment on tasks for communication
  - Dashboard view of all active/completed tasks

### 2. Professionals
- **Purpose**: Execute client tasks and provide services
- **Identification**: Unique professional codes (not personal names)
- **Capabilities**:
  - View assigned tasks from clients
  - Update task status and stages
  - Upload deliverables and documents
  - Communicate via internal comments
  - Access client information needed for task completion

### 3. Admins
- **Purpose**: Platform management and user verification
- **Responsibilities**:
  - Verify client PAN and Aadhar numbers
  - Approve/reject client profile registrations
  - Oversee all tasks and assignments
  - Manual task reassignment if needed
  - Full visibility across all users and tasks

## Core Features

### Authentication & Registration
- **Client Registration**: Name, PAN, Aadhar, Phone, Email (mandatory)
- **Admin Verification**: Manual PAN/Aadhar validation before profile activation
- **Future**: OTP-based login via SMS/WhatsApp (deferred)

### Task Management
- **Multi-Service Support**: Clients can request multiple service types
- **Auto-Assignment**: Professionals assigned based on:
  - Task type specialization
  - Current availability/workload
- **Task Stages**: Defined progression (Initiated → Docs Received → In Progress → Completed)
- **Progress Tracking**: Visual progress bars for clients

### Document Flow
- **Current**: Email-based document submission
- **Platform**: Professional upload, client download
- **Future**: Full dashboard-based upload for clients

### Communication
- **Internal Comments**: Per-task comment threads
- **Privacy**: Professional identity masked from clients
- **Future**: WhatsApp integration for notifications

### Notifications
- **Dashboard**: In-app notifications for task updates
- **Future**: WhatsApp notifications for major events

### Payments (Deferred)
- **Methods**: UPI, Credit/Debit cards
- **Implementation**: Payment link generation
- **Integration**: Razorpay or similar gateway

## Technical Architecture

### Backend
- **Framework**: Python 3.x + Django
- **Database**: PostgreSQL (production) / SQLite (development)
- **API**: Django REST Framework (optional for future expansion)
- **Background Tasks**: Celery (for OTP/notifications - deferred)

### Frontend
- **Templates**: Django templates + Bootstrap 5
- **Approach**: Simple, informative, easy-to-use interface
- **Enhancement**: HTMX for dynamic behavior (optional)
- **Future**: React/Vue if complexity increases

### Models Structure
```python
# Custom User Model
- phone, role, pan_number, aadhar_number
- is_verified, code (for professionals)

# Task Model
- task_id, client, professional, task_type
- status, created_at, stages

# Document Model
- task, uploaded_by, file, uploaded_at

# Comment Model
- task, user, content, timestamp
```

## Development Phases

### Phase 1 (MVP)
1. User registration and admin verification
2. Basic task creation and assignment
3. Role-based dashboards
4. Document upload/download
5. Internal comment system
6. Admin panel

### Phase 2 (Enhanced)
1. OTP-based authentication
2. WhatsApp notifications
3. Payment integration
4. Advanced task analytics
5. Mobile responsiveness

### Phase 3 (Advanced)
1. WhatsApp chat integration
2. Advanced reporting
3. API for mobile apps
4. Third-party integrations

## Privacy & Security
- Professional anonymity maintained for clients
- Role-based access control
- Secure document storage
- Admin oversight for all operations
- PAN/Aadhar validation for client verification

## Notion-Compatible Backlog Structure
```
Epic → User Story → Task
- User Management → Registration/Verification → Forms, Validation, Admin Panel
- Task Management → Creation/Assignment → Auto-assignment, Dashboard Views
- Communication → Comments/Notifications → Internal threads, Dashboard alerts
- Documents → Upload/Download → File handling, Security
- Admin → Management Panel → Verification, Oversight, Analytics
```

---

**Created**: July 26, 2025  
**Last Updated**: July 26, 2025  
**Status**: Development Ready  
**Tech Lead**: Cascade AI Assistant
