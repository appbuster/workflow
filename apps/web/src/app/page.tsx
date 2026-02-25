import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          Welcome to <span className="text-blue-600">Workflow</span>
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Your all-in-one workspace for notes, documents, and collaboration.
          Organize your thoughts, manage projects, and work together seamlessly.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/workspaces" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
            Get Started
          </Link>
          <Link href="/pages" className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium">
            View Pages
          </Link>
        </div>
      </div>
      
      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl">
        <div className="p-6 bg-white rounded-xl shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">📝 Pages & Blocks</h3>
          <p className="text-gray-600">Create rich documents with text, images, code, and more.</p>
        </div>
        <div className="p-6 bg-white rounded-xl shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">🗂️ Workspaces</h3>
          <p className="text-gray-600">Organize your work into dedicated workspaces.</p>
        </div>
        <div className="p-6 bg-white rounded-xl shadow-sm border">
          <h3 className="text-lg font-semibold mb-2">🏷️ Tags & Templates</h3>
          <p className="text-gray-600">Categorize with tags and reuse templates.</p>
        </div>
      </div>
    </div>
  );
}
