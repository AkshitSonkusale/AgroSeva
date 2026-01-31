export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Main Content - Navbar is already in root layout */}
      <main>{children}</main>
    </div>
  );
}