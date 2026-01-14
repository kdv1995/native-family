import { Screen } from '@/components/Screen';
import { OfflineBanner } from '@/components/OfflineBanner';
import { InfoBanner } from '@/components/InfoBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { signUp } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';

export default function SignUpScreen() {
  const router = useRouter();
  const setSession = useAppStore((state) => state.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSubmit = async () => {
    setStatus(null);
    setLoading(true);
    try {
      const session = await signUp({ email, password, displayName });
      if (session) setSession(session);
      setStatus({
        type: 'success',
        message: 'Account created. Check your email to confirm, then continue.',
      });
      Alert.alert('Confirm your email', 'Open the confirmation email to activate your account.');
      router.replace('/onboarding');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Check your details and try again.';
      setStatus({ type: 'error', message });
      Alert.alert('Sign up failed', message);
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
          <Text className="text-2xl font-bold text-foreground">Create account</Text>
          <Text className="text-muted-foreground">Sign up to set up your household.</Text>
        </View>
        <View className="gap-3">
          <Input
            placeholder="Display name"
            value={displayName}
            onChangeText={setDisplayName}
          />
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
            <Text>{loading ? 'Creating account…' : 'Sign up'}</Text>
          </Button>
        </View>
        <View className="flex-row items-center gap-2">
          <Text className="text-muted-foreground">Already registered?</Text>
          <Link href="/(auth)/sign-in">
            <Text className="text-primary underline">Sign in</Text>
          </Link>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
