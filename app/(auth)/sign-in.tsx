import { Screen } from '@/components/Screen';
import { OfflineBanner } from '@/components/OfflineBanner';
import { InfoBanner } from '@/components/InfoBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { signIn } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

export default function SignInScreen() {
  const router = useRouter();
  const setSession = useAppStore((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSubmit = async () => {
    setStatus(null);
    setLoading(true);
    try {
      const session = await signIn({ email, password });
      if (session) setSession(session);
      setStatus({ type: 'success', message: 'Signed in! Redirecting…' });
      router.replace('/');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Please check your credentials.';
      setStatus({ type: 'error', message });
      Alert.alert('Sign in failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        className="flex-1 gap-4">
        <OfflineBanner />
        {status ? <InfoBanner type={status.type} message={status.message} /> : null}
        <View className="gap-2">
          <Text className="text-2xl font-bold text-foreground">Welcome back</Text>
          <Text className="text-muted-foreground">Sign in to continue.</Text>
        </View>
        <View className="gap-3">
          <Input
            placeholder="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Input
            placeholder="Password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <Button disabled={loading} onPress={handleSubmit} className="mt-2">
            <Text>{loading ? 'Signing in…' : 'Sign in'}</Text>
          </Button>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-muted-foreground">No account?</Text>
          <Link href="/(auth)/sign-up">
            <Text className="text-primary underline">Create one</Text>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
