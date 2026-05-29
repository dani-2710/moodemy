import React from 'react';
import { StyleSheet, Text, View, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { GradientView } from '../../components/ui/GradientView';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { User, Mail, ShieldAlert, LogOut } from 'lucide-react-native';

export default function StudentProfile() {
  const router = useRouter();
  const { profile, signOut } = useAuthStore();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Moodemy?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/');
        },
      },
    ]);
  };

  return (
    <GradientView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Profile</Text>
        <Text style={styles.subtitle}>Manage your university credentials</Text>
      </View>

      <View style={styles.content}>
        <Card variant="glass" style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarEmoji}>😃</Text>
          </View>
          <Text style={styles.profileName}>{profile?.name || 'Student'}</Text>
          <Text style={styles.profileRole}>Role: Student Participant</Text>
        </Card>

        <Card variant="glass" style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Mail size={18} color="rgba(255,255,255,0.4)" style={styles.infoIcon} />
            <View>
              <Text style={styles.infoLabel}>University Email</Text>
              <Text style={styles.infoValue}>{profile?.email || 'N/A'}</Text>
            </View>
          </View>

          <View style={[styles.infoRow, styles.lastRow]}>
            <ShieldAlert size={18} color="rgba(255,255,255,0.4)" style={styles.infoIcon} />
            <View>
              <Text style={styles.infoLabel}>Account Privileges</Text>
              <Text style={styles.infoValue}>Student (Submit Live Reactions)</Text>
            </View>
          </View>
        </Card>

        <Button
          title="Sign Out"
          onPress={handleLogout}
          variant="danger"
          style={styles.logoutButton}
        />
      </View>
    </GradientView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 13,
    marginTop: 4,
    fontWeight: '500',
  },
  content: {
    padding: 24,
    flex: 1,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.25)',
  },
  avatarEmoji: {
    fontSize: 40,
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  profileRole: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  infoCard: {
    marginBottom: 32,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  infoIcon: {
    marginRight: 16,
  },
  infoLabel: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 11,
    fontWeight: '600',
  },
  infoValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 2,
  },
  logoutButton: {
    marginTop: 'auto',
  },
});
