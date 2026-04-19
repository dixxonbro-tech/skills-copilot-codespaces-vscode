import React, { useState, useEffect } from 'react';
import { Button } from '@/app/planner/components/ui/button';
import { Input } from '@/app/planner/components/ui/input';
import { Label } from '@/app/planner/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/planner/components/ui/card';
import { Badge } from '@/app/planner/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/planner/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/app/planner/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/planner/components/ui/table';
import { Users, UserPlus, Mail, Shield, Trash2, Crown, X, Check, Clock } from 'lucide-react';
import { toast } from 'sonner';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const API_BASE = `${SUPABASE_URL}/functions/v1/make-server-6c8332a9`;

// Stub auth hook — will be replaced when MastermindContext auth is wired
function useAuth() {
  return {
    user: { id: 'local', role: 'Mastermind' as const, email: '' },
    accessToken: '',
  };
}

type AppRole = 'Mastermind' | 'Coordinator' | 'Planner' | 'Assistant' | 'Viewer';

interface TeamMember {
  userId: string;
  email: string;
  name: string;
  role: AppRole;
  createdAt?: string;
  addedAt?: string;
}

interface Invitation {
  id: string;
  email: string;
  name: string;
  role: AppRole;
  status: string;
  createdAt: string;
  expiresAt: string;
  invitedByName: string;
}

const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  'Mastermind': 'Full access - can manage company, team, and all settings',
  'Coordinator': 'Can manage events, vendors, finances, and invite users',
  'Planner': 'Can create and edit events, vendors, and venues',
  'Assistant': 'Can view and assist with events and tasks',
  'Viewer': 'Read-only access to events and resources',
};

const ROLE_BADGES: Record<AppRole, string> = {
  'Mastermind': 'bg-purple-500 text-white',
  'Coordinator': 'bg-emerald-500 text-white',
  'Planner': 'bg-amber-500 text-white',
  'Assistant': 'bg-blue-500 text-white',
  'Viewer': 'bg-gray-500 text-white',
};

export function TeamManagement() {
  const { user, accessToken } = useAuth();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', name: '', role: 'Planner' as AppRole });

  const canManageTeam = user?.role === 'Mastermind';
  const canInvite = user?.role === 'Mastermind' || user?.role === 'Coordinator';

  useEffect(() => {
    fetchTeamData();
  }, []);

  const fetchTeamData = async () => {
    try {
      setLoading(true);

      // Skip network requests if Supabase URL isn't configured
      if (!SUPABASE_URL) {
        // Use mock data for local development
        setTeamMembers([
          { userId: 'owner-1', email: 'owner@agency.com', name: 'Agency Owner', role: 'Mastermind', createdAt: new Date().toISOString() },
        ]);
        setInvitations([]);
        return;
      }

      // Fetch team members
      const membersRes = await fetch(`${API_BASE}/team/members`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (membersRes.ok) {
        const data = await membersRes.json();
        setTeamMembers(data.members || []);
      }

      // Fetch invitations (if user has permission)
      if (canInvite) {
        const invitesRes = await fetch(`${API_BASE}/team/invitations`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (invitesRes.ok) {
          const data = await invitesRes.json();
          setInvitations(data.invitations || []);
        }
      }
    } catch (error) {
      console.error('Error fetching team data:', error);
      // Don't show toast error in dev if API isn't configured
      if (SUPABASE_URL) {
        toast.error('Failed to load team data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteForm.email || !inviteForm.name || !inviteForm.role) {
      toast.error('Please fill in all fields');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteForm.email)) {
      toast.error('Invalid email address', {
        description: 'Please enter a valid email address'
      });
      return;
    }

    if (!SUPABASE_URL) {
      toast.info('Team invitations will be available once the API is configured');
      setInviteDialogOpen(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/team/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(inviteForm),
      });

      const responseText = await res.text();

      if (!res.ok) {
        let errorMessage = 'Failed to send invitation';
        let errorDescription = '';

        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.error || errorMessage;

          // Provide helpful guidance based on error type
          if (res.status === 403) {
            errorDescription = 'You need Mastermind or Coordinator permissions to invite team members';
          } else if (res.status === 401) {
            errorDescription = 'Your session may have expired. Please try logging in again';
          } else if (res.status === 400) {
            errorDescription = 'Please check that all fields are filled correctly';
          }
        } catch {
          errorMessage = responseText || errorMessage;
        }

        toast.error(errorMessage, {
          description: errorDescription || undefined
        });
        return;
      }

      const data = responseText ? JSON.parse(responseText) : {};

      toast.success(`Invitation sent to ${inviteForm.email}`, {
        description: data.invitation?.id ? `They can use invitation code: ${data.invitation.id}` : 'The team member can now sign up to join your company',
      });

      setInviteDialogOpen(false);
      setInviteForm({ email: '', name: '', role: 'Planner' });
      fetchTeamData();
    } catch (error: any) {
      console.error('Error sending invitation:', error);
      toast.error('Failed to send invitation', {
        description: error.message || 'An unexpected error occurred. Please try again.'
      });
    }
  };

  const handleCancelInvitation = async (invitationId: string) => {
    if (!SUPABASE_URL) { toast.info('API not configured'); return; }
    try {
      const res = await fetch(`${API_BASE}/team/invitation/${invitationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!res.ok) {
        const errorText = await res.text();
        let errorMessage = 'Failed to cancel invitation';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch {
          // If parsing fails, use the default error message
        }
        throw new Error(errorMessage);
      }

      toast.success('Invitation cancelled');
      fetchTeamData();
    } catch (error: any) {
      console.error('Error cancelling invitation:', error);
      toast.error(error.message || 'Failed to cancel invitation');
    }
  };

  const handleUpdateRole = async (userId: string, newRole: AppRole) => {
    if (!SUPABASE_URL) { toast.info('API not configured'); return; }
    try {
      const res = await fetch(`${API_BASE}/team/member/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update role');
      }

      toast.success(`Role updated to ${newRole}`);
      fetchTeamData();
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast.error(error.message || 'Failed to update role');
    }
  };

  const handleRemoveMember = async (userId: string, name: string) => {
    if (!SUPABASE_URL) { toast.info('API not configured'); return; }
    if (!confirm(`Are you sure you want to remove ${name} from the team?`)) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/team/member/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove team member');
      }

      toast.success(`${name} has been removed from the team`);
      fetchTeamData();
    } catch (error: any) {
      console.error('Error removing team member:', error);
      toast.error(error.message || 'Failed to remove team member');
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-zinc-400">Loading team data...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Team Members */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Members ({teamMembers.length})
            </CardTitle>
            <CardDescription className="text-zinc-400">
              Manage your team and their roles
            </CardDescription>
          </div>
          {canInvite && (
            <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Invite Member
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
                <DialogHeader>
                  <DialogTitle>Invite Team Member</DialogTitle>
                  <DialogDescription className="text-zinc-400">
                    Send an invitation to join your team
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="invite-email" className="text-zinc-300">Email</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="colleague@example.com"
                      value={inviteForm.email}
                      onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                      className="bg-zinc-800 border-zinc-700 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="invite-name" className="text-zinc-300">Full Name</Label>
                    <Input
                      id="invite-name"
                      placeholder="John Doe"
                      value={inviteForm.name}
                      onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                      className="bg-zinc-800 border-zinc-700 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="invite-role" className="text-zinc-300">Role</Label>
                    <Select
                      value={inviteForm.role}
                      onValueChange={(val) => setInviteForm({ ...inviteForm, role: val as AppRole })}
                    >
                      <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-800 border-zinc-700">
                        {(user?.role === 'Mastermind' ? ['Mastermind', 'Coordinator', 'Planner', 'Assistant', 'Viewer'] : ['Planner', 'Assistant', 'Viewer']).map((role) => (
                          <SelectItem key={role} value={role} className="text-white">
                            <div>
                              <div className="font-medium">{role}</div>
                              <div className="text-xs text-zinc-400">{ROLE_DESCRIPTIONS[role as AppRole]}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-zinc-400 mt-1">{ROLE_DESCRIPTIONS[inviteForm.role]}</p>
                  </div>
                  <Button onClick={handleInvite} className="w-full bg-emerald-600 hover:bg-emerald-700">
                    <Mail className="h-4 w-4 mr-2" />
                    Send Invitation
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="text-zinc-400">Name</TableHead>
                <TableHead className="text-zinc-400">Email</TableHead>
                <TableHead className="text-zinc-400">Role</TableHead>
                {canManageTeam && <TableHead className="text-zinc-400">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamMembers.map((member) => (
                <TableRow key={member.userId} className="border-white/10">
                  <TableCell className="text-white">
                    <div className="flex items-center gap-2">
                      {member.name}
                      {member.userId === user?.id && (
                        <Badge variant="outline" className="text-xs">You</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-zinc-300">{member.email}</TableCell>
                  <TableCell>
                    {canManageTeam && member.userId !== user?.id ? (
                      <Select
                        value={member.role}
                        onValueChange={(val) => handleUpdateRole(member.userId, val as AppRole)}
                      >
                        <SelectTrigger className={`w-40 ${ROLE_BADGES[member.role]}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-800 border-zinc-700">
                          {(['Mastermind', 'Coordinator', 'Planner', 'Assistant', 'Viewer'] as AppRole[]).map((role) => (
                            <SelectItem key={role} value={role} className="text-white">
                              {role}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge className={ROLE_BADGES[member.role]}>
                        {member.role === 'Mastermind' && <Crown className="h-3 w-3 mr-1" />}
                        {member.role}
                      </Badge>
                    )}
                  </TableCell>
                  {canManageTeam && (
                    <TableCell>
                      {member.userId !== user?.id && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveMember(member.userId, member.name)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {canInvite && invitations.length > 0 && (
        <Card className="bg-white/10 backdrop-blur-md border-white/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Pending Invitations ({invitations.length})
            </CardTitle>
            <CardDescription className="text-zinc-400">
              Invitations waiting to be accepted
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-zinc-400">Email</TableHead>
                  <TableHead className="text-zinc-400">Name</TableHead>
                  <TableHead className="text-zinc-400">Role</TableHead>
                  <TableHead className="text-zinc-400">Invited By</TableHead>
                  <TableHead className="text-zinc-400">Expires</TableHead>
                  <TableHead className="text-zinc-400">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((invitation) => (
                  <TableRow key={invitation.id} className="border-white/10">
                    <TableCell className="text-white">{invitation.email}</TableCell>
                    <TableCell className="text-zinc-300">{invitation.name}</TableCell>
                    <TableCell>
                      <Badge className={ROLE_BADGES[invitation.role]}>{invitation.role}</Badge>
                    </TableCell>
                    <TableCell className="text-zinc-300">{invitation.invitedByName}</TableCell>
                    <TableCell className="text-zinc-400 text-sm">
                      {new Date(invitation.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancelInvitation(invitation.id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Role Permissions Reference */}
      <Card className="bg-white/10 backdrop-blur-md border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Role Permissions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {(Object.keys(ROLE_DESCRIPTIONS) as AppRole[]).map((role) => (
              <div key={role} className="flex items-start gap-3">
                <Badge className={ROLE_BADGES[role]}>
                  {role === 'Mastermind' && <Crown className="h-3 w-3 mr-1" />}
                  {role}
                </Badge>
                <p className="text-sm text-zinc-400">{ROLE_DESCRIPTIONS[role]}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}