# TaskFlow — Interactive To-Do List with LocalStorage

A fast, lightweight, zero-dependency static web application for managing tasks using vanilla HTML, CSS, and JavaScript.

## Features

- **Add Tasks**: Click **Add Task** or press **Enter** in the input field, with priority levels (`High`, `Medium`, `Low`).
- **Complete & Uncomplete**: Toggle task completion with live progress bar and statistics (`Total`, `Active`, `Done`).
- **Inline Editing**: Click the edit icon or double-click any task to rename it (`Enter` to save, `Escape` to cancel).
- **Delete & Clear**: Remove individual tasks or clear all completed tasks in one click.
- **Filter & Search**: Switch between `All`, `Active`, and `Completed` views and filter tasks by keyword.
- **LocalStorage Persistence**: Tasks and dark/light theme preference persist automatically across page reloads.

## Project Structure

- `index.html` — Semantic markup and accessible structure
- `styles.css` — Responsive layout, CSS variables, and light/dark themes
- `app.js` — DOM manipulation, event listeners (`click`, `keydown`, `change`, `input`, `dblclick`), and `localStorage` state persistence

## Running Locally

Open `index.html` directly in any browser, or serve the folder with any static server:

```bash
npx serve .
```
