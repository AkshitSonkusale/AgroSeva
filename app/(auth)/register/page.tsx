'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Link from 'next/link';
import { INDIAN_STATES_DISTRICTS } from '@/lib/constants/states-districts';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    state: '',
    district: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);

  const supabase = createClient();
  const router = useRouter();

  // Update available districts when state changes
  useEffect(() => {
    if (formData.state) {
      setAvailableDistricts(INDIAN_STATES_DISTRICTS[formData.state] || []);
      setFormData(prev => ({ ...prev, district: '' })); // Reset district
    } else {
      setAvailableDistricts([]);
    }
  }, [formData.state]);

  // Redirect authenticated users from the register page
  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        router.replace('/dashboard');
      }
    };
    checkUser();
  }, [router, supabase]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (!formData.fullName || !formData.phone || !formData.state || !formData.district) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    // Validate phone number (10 digits)
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(formData.phone)) {
      setError('Please enter a valid 10-digit phone number.');
      setLoading(false);
      return;
    }

    try {
      // Create a unique email from phone number (for Supabase auth requirement)
      const email = `${formData.phone}@agroseva.app`;
      const password = formData.phone; // Use phone as password (simple for hackathon)

      // Check if user already exists in our 'users' profile table
      const { data: existingProfile, error: profileFetchError } = await supabase
        .from('users')
        .select('id')
        .eq('phone', formData.phone)
        .single();

      if (profileFetchError && profileFetchError.code !== 'PGRST116') { // PGRST116 means no rows found
        console.error('Error checking existing profile:', profileFetchError);
        setError('An error occurred while checking your phone number. Please try again.');
        setLoading(false);
        return;
      }

      if (existingProfile) {
        // Redirect to login page if phone number is already registered in our profile table
        setLoading(false);
        router.push('/login?status=already_registered');
        return;
      }

      // Sign up new user in Supabase Auth
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: formData.fullName,
            phone: formData.phone
          },
          emailRedirectTo: undefined // Disable email confirmation
        }
      });

      if (signUpError) {
        console.error('Signup error:', signUpError);
        if (signUpError.message.includes('User already registered')) {
          setLoading(false);
          router.push('/login?status=already_registered');
          return;
        }
        setError('Error creating account: ' + signUpError.message);
        setLoading(false);
        return;
      }

      if (!authData.user) {
        setError('Error creating account. Please try again.');
        setLoading(false);
        return;
      }

      // Create user profile in 'users' table
      const { error: profileCreationError } = await supabase.from('users').insert({
        id: authData.user.id,
        email: email,
        full_name: formData.fullName,
        phone: formData.phone,
        state: formData.state,
        district: formData.district,
      });

      if (profileCreationError) {
        console.error('Profile creation error:', profileCreationError);
        setError('Account created, but failed to save profile details. Please contact support.');
        setLoading(false);
        await supabase.auth.signOut();
        return;
      }

      // Auto sign-in
      const { error: finalSignInError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (finalSignInError) {
        console.error('Auto sign-in error after registration:', finalSignInError);
        setError('Account created, but failed to log you in automatically. Please try signing in.');
        setLoading(false);
        return;
      }
      
      router.push('/dashboard');
      router.refresh();

    } catch (err) {
      console.error('Unexpected error during registration:', err);
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-green-50 to-white">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="text-5xl mb-4">🌾</div>
          <CardTitle className="text-3xl">Welcome to AgroSeva</CardTitle>
          <CardDescription className="text-base mt-2">
            Smart Farming Advisory for Indian Farmers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            
            <div>
              <label className="block text-sm font-medium mb-2">
                Full Name <span className="text-red-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                required
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <Input
                type="tel"
                placeholder="10-digit mobile number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                required
                maxLength={10}
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-1">
                Example: 9876543210
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                State <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                required
              >
                <option value="">Select your state</option>
                {Object.keys(INDIAN_STATES_DISTRICTS).sort().map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                District <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                required
                disabled={!formData.state}
              >
                <option value="">
                  {formData.state ? 'Select your district' : 'Please select a state first'}
                </option>
                {availableDistricts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              className="w-full bg-green-600 hover:bg-green-700 text-white py-6 text-lg"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Get Started '}
            </Button>
          </form>

          <p className="text-center mt-6 text-sm text-gray-600">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-600 hover:underline">
              Sign in here
            </Link>
          </p>

          <div className="mt-6 text-center text-sm text-gray-600">
            <p>By registering, you agree to receive farming advisories</p>
            <p className="mt-2">🌾 Empowering Farmers with Technology</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}