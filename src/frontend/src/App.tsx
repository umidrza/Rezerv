import { BrowserRouter } from "react-router";
import ErrorBoundary from "./shared/components/ErrorBoundary";
import AppRouter from "./app/router/AppRouter";

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
    </BrowserRouter>
  );
}
