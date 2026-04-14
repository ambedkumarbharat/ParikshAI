import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-4">
      <div className="text-center animate-slide-up">
        <div className="text-8xl mb-6">🌌</div>
        <h1 className="text-6xl font-extrabold gradient-text mb-4">404</h1>
        <p className="text-xl text-text-secondary mb-8">
          This path doesn't exist in your roadmap... yet.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 gradient-primary text-white font-medium rounded-xl px-6 py-3 hover:opacity-90 transition-opacity"
        >
          ← Back to NeuraPath
        </Link>
      </div>
    </div>
  );
}
