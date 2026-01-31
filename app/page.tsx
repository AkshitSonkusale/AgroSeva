import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Leaf, TrendingUp, Bell, Users } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-white to-green-50">
      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="text-7xl mb-6">🌾</div>
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Welcome to AgroSeva
        </h1>
        <p className="text-2xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Smart Farming Advisory Platform for Indian Farmers
        </p>
        <p className="text-lg text-gray-500 mb-12 max-w-2xl mx-auto">
          Get personalized farming advice, track your crops, detect diseases with AI, 
          and connect with your farming community - all in one place.
        </p>
        
        <Link href="/register">
          <Button 
            size="lg" 
            className="bg-green-600 hover:bg-green-700 text-white px-12 py-6 text-xl"
          >
            Get Started !
          </Button>
        </Link>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">
          Why Farmers Love AgroSeva
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1 */}
          <div className="bg-white p-6 rounded-lg shadow-md text-center hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-xl font-semibold mb-2">Crop Tracking</h3>
            <p className="text-gray-600">
              Monitor crop growth stages and get timely alerts
            </p>
          </div>

          {/* Feature 2 */}
          <div className="bg-white p-6 rounded-lg shadow-md text-center hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">🌤️</div>
            <h3 className="text-xl font-semibold mb-2">Weather Updates</h3>
            <p className="text-gray-600">
              Real-time weather data for better farming decisions
            </p>
          </div>

          {/* Feature 3 */}
          <div className="bg-white p-6 rounded-lg shadow-md text-center hover:shadow-lg transition-shadow">
            <div className="text-4xl mb-4">👥</div>
            <h3 className="text-xl font-semibold mb-2">Crop Advisories</h3>
            <p className="text-gray-600">
              Get specific crop advice
            </p>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-green-50 py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">
            How AgroSeva Works
          </h2>
          
          <div className="space-y-8">
            <div className="flex items-start gap-4">
              <div className="bg-green-600 text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-xl flex-shrink-0">
                1
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Register with Phone Number</h3>
                <p className="text-gray-600">
                  Quick and easy registration - just your name and phone number
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-green-600 text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-xl flex-shrink-0">
                2
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Add Your Crops</h3>
                <p className="text-gray-600">
                  Tell us what you're growing, when you planted, and your location
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="bg-green-600 text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-xl flex-shrink-0">
                3
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Get Personalized Advice</h3>
                <p className="text-gray-600">
                  Receive timely advisories based on crop stage, weather, and local conditions
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      
    </div>
  );
}