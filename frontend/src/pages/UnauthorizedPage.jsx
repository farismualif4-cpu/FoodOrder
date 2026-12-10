import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathByRole } from '../utils/roles';

export function UnauthorizedPage() {
  const { user } = useAuth();
  const homePath = user ? getDashboardPathByRole(user.role) : '/';

  return (
    <div className="mx-auto max-w-lg py-10">
      <Card className="p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-navy">Access Denied</h1>
        <p className="mt-2 text-sm text-navy-muted">
          You do not have permission to view this page with your current account role.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to={homePath}>
            <Button>Go to My Dashboard</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Overview</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
