import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView
} from 'react-native';
import { COLORS, SPACING } from '../theme';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { RootStackScreenProps } from '../navigation/types';
import { verifyRequest } from '../api/auth';

type Props = RootStackScreenProps<'VerifyCode'>;

export default function VerifyCode({ route, navigation }: Props) {
  const { email, challengeToken } = route.params;
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerifySubmit = async () => {
    setError('');
    
    if (code.length !== 6) {
      setError('El código debe tener exactamente 6 dígitos.');
      return;
    }

    setIsLoading(true);

    try {
      await verifyRequest(challengeToken, code);
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo verificar el código');
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        
        <View style={styles.headerContainer}>
          <Text style={styles.logoText}>Autenticador MFA</Text>
          <Text style={styles.subtitleText}>
            Escribe el código de tu app de autenticación para:
          </Text>
          <Text style={styles.emailText}>{email}</Text>
        </View>

        {/* --- OPCIÓN: CÓDIGO MANUAL --- */}
        <Input
          label="Código TOTP"
          placeholder="123456"
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          maxLength={6}
          editable={!isLoading}
          error={error}
        />

        <Button
          label="Verificar Código"
          onPress={handleVerifySubmit}
          isLoading={isLoading}
          style={styles.buttonSpacer}
        />

        <Button
          label="Volver al inicio de sesión"
          onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Login' }] })}
          disabled={isLoading}
          style={styles.buttonSpacer}
        />

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  headerContainer: {
    marginBottom: SPACING.xl,
    alignItems: 'center',
  },
  logoText: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitleText: {
    color: COLORS.textMuted,
    fontSize: 15,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  emailText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
    marginTop: SPACING.sm,
  },
  buttonSpacer: {
    marginTop: SPACING.xs,
  },
});