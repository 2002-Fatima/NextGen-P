import { Link } from 'react-router-dom';
import { FaSadTear } from 'react-icons/fa';

const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4 text-center">
      <div className="bg-white shadow-md rounded-2xl p-10 max-w-lg w-full border border-gray-100">
        <FaSadTear className="text-6xl text-red-500 mb-6 mx-auto" />
        <h1 className="text-4xl font-bold text-gray-800 mb-3">404 - Page Not Found</h1>
        <p className="text-gray-600 text-md mb-6">
          Sorry, the page you’re looking for doesn’t exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-block px-6 py-2 text-white bg-indigo-600 hover:bg-indigo-700 font-semibold rounded-lg shadow transition"
        >
          Go back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
