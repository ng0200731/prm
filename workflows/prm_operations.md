# PRM Operations Workflow

*Last updated: 2026-04-03*

## Overview

The PRM (Project Relationship Monitoring) web application manages customers, projects, and project teams. It runs as a local FastAPI server with SQLite storage.

## Starting the Application

```bash
py app.py
```

Opens at `http://127.0.0.1:8000`.

## Core Operations

### Creating a Customer

1. Click "Customer" under CREATE in the sidebar, or go to Manage > Customers and click "+ Create Customer"
2. Fill in the modal form (Name is required)
3. Save — customer appears in the customers list

### Creating a Project

1. Click "Project" under CREATE in the sidebar, or go to Manage > Projects and click "+ Create Project"
2. Fill in project details — Name and Customer are required
3. Set status, priority, dates, budget, risk level as needed
4. Save — project appears in the projects list

### Building a Project Team

1. Click "Project Team" under CREATE in the sidebar
2. Select the project from the dropdown
3. Click "+ Add Team Member"
4. Choose a customer, fill in contact details, and assign a role
5. Repeat for each team member

### Managing Roles

1. Go to Manage > Roles
2. Default roles: IT, Manager, CS, Finance
3. Click "+ Add Role" to create custom roles
4. Default roles cannot be deleted

### Project Detail View

Click any project name to open its detail page with tabs:

- **Tasks** — Add, edit, delete tasks with assignees, priorities, due dates, and estimated/actual hours
- **Milestones** — Track key dates and completion status
- **Team** — View and manage project team members
- **Risks** — Log risks with likelihood, impact, and mitigation plans
- **Time Logs** — Track hours per person per task
- **Comments** — Add notes and updates
- **History** — View status change audit trail

### Dashboard

The dashboard shows:
- Active project count
- Task completion rate
- Overdue milestones
- High-risk project count
- Budget utilization
- Project status breakdown
- Upcoming milestones (14 days)
- Recent activity feed

## Data Storage

- Database: `.tmp/prm.db` (SQLite)
- File uploads: `.tmp/uploads/`
- Schema: `sql/schema.sql`

Both `.tmp/prm.db` and `.tmp/uploads/` should be backed up together.

## Notes

- All forms include honeypot bot protection (hidden "company" field)
- Deletions are soft (is_active = 0) for customers and projects
- Status changes are logged in project_status_history
- Comments and attachments are polymorphic — they can be attached to any entity type
