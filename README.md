# User Dashboard Angular

Angular dashboard project created in a separate directory with Yarn package management.

## Overview

This application implements a user management dashboard with:

- A dynamic user table with `Name`, `Email`, and `Role` columns
- A lazy-loaded modal form for adding users
- A lazy-loaded Chart.js pie chart for role distribution
- RxJS `BehaviorSubject` state management through `UserService`
- Real-time updates for both the table and chart after user creation
- Bonus filtering, pagination, loading indicators, and transitions

Theme direction:

- Primary colors: `#383838` and `#1c4980`
- Button height: `48px`
- Input height: `48px`

## Project Location

```bash
/Users/rahul/Documents/personal-project/user-dashboard-angular
```

## Tech Stack

- Angular 20 standalone application architecture
- RxJS
- Chart.js
- Yarn

## Implemented Requirements

### Dashboard

- `UserDashboardComponent` renders the dashboard shell, user table, chart area, filter, pagination, and modal trigger.
- The table updates automatically from the shared `users$` stream.
- The role chart updates from the same source of truth.

### Lazy Loading

- `Chart.js` is loaded dynamically with `import('chart.js/auto')` inside the dashboard component.
- `UserFormComponent` is loaded only when the user clicks `Add User`.
- The production build output confirms separate lazy chunks for both the chart bundle and the form bundle.

### User Form

- `UserFormComponent` includes:
  - Name input
  - Email input
  - Role dropdown
- Validation is enforced for all required fields.
- Submit emits the new user to the parent and closes the modal.

### RxJS State Management

- `UserService` owns a `BehaviorSubject<User[]>`.
- `users$` is consumed by the dashboard for:
  - Table rendering
  - Role counting
  - Chart refresh
  - Filtered and paginated views

### Dynamic Updates

- Adding a user appends it to shared state.
- The user table reflects the new record immediately.
- The pie chart recalculates role counts immediately.

## Key Files

- `src/app/features/user-dashboard/`
  - dashboard logic, chart initialization, modal control, filtering, pagination
- `src/app/features/user-form/`
  - lazy-loaded modal form component
- `src/app/services/user.service.ts`
  - RxJS `BehaviorSubject` state store
- `src/app/models/user.model.ts`
  - shared user and role types

## Run Locally

Install dependencies:

```bash
yarn install
```

Start the development server:

```bash
yarn start
```

Open:

```bash
http://localhost:4200
```

## Build

Production build:

```bash
yarn build
```

Direct Angular CLI build:

```bash
./node_modules/.bin/ng build
```

## Verification Notes

- The project builds successfully in production mode.
- Lazy chunk splitting is present for:
  - `user-form-component`
  - Chart.js `auto`
- The UI includes loading states, transitions, filtering, and pagination.

## Suggested Next Enhancements

- Persist users to local storage or an API
- Add edit/delete actions
- Add unit tests for `UserService` and dashboard interactions
