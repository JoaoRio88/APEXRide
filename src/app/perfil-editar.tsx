import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSession } from '@/api/auth';
import { MyBike, saveMyProfile, useMyProfile } from '@/api/profile';
import { OptionPicker } from '@/components/profile/OptionPicker';
import { AppText, Banner, Card, GloveButton, Screen, SectionHeader } from '@/components/ui';
import { bikeBrands, bikeModels } from '@/data/motorcycles';
import { pickImage, PickedImage } from '@/platform/imagePicker';
import { colors, gradients, radius, spacing, touch, typography } from '@/theme';

const thisYear = new Date().getFullYear();

/** Criar ou editar o perfil: nome, foto, mota (marca, modelo, ano, km) e foto da mota. */
export default function PerfilEditarScreen() {
  const { session } = useSession();
  const userId = session?.user.id;
  const profile = useMyProfile(userId);

  const [name, setName] = useState(profile.displayName);
  const [avatar, setAvatar] = useState<PickedImage | null>(null);
  const [brand, setBrand] = useState<string | null>(profile.bike?.brand ?? null);
  const [model, setModel] = useState<string | null>(profile.bike?.model ?? null);
  const [year, setYear] = useState(profile.bike?.year ? String(profile.bike.year) : '');
  const [km, setKm] = useState(profile.bike?.km != null ? String(profile.bike.km) : '');
  const [bikePhoto, setBikePhoto] = useState<PickedImage | null>(null);
  const [saving, setSaving] = useState(false);

  const choose = async (aspect: [number, number], set: (p: PickedImage) => void) => {
    try {
      const p = await pickImage(aspect);
      if (p) set(p);
    } catch (e) {
      Alert.alert('Não foi possível abrir as fotos', e instanceof Error ? e.message : String(e));
    }
  };

  const yearNum = year ? Number(year) : null;
  const kmNum = km ? Number(km.replace(/\D/g, '')) : null;
  const yearBad = yearNum != null && (!Number.isInteger(yearNum) || yearNum < 1950 || yearNum > thisYear + 1);

  const save = async () => {
    if (yearBad) return Alert.alert('Ano inválido', `Indica um ano entre 1950 e ${thisYear + 1}.`);
    const bike: MyBike | null =
      brand && model ? { brand, model, year: yearNum, km: kmNum, photoUrl: profile.bike?.photoUrl ?? null } : null;
    setSaving(true);
    try {
      const where = await saveMyProfile(userId, {
        displayName: name,
        avatarUrl: profile.avatarUrl,
        bike,
        newAvatar: avatar,
        newBikePhoto: bikePhoto,
      });
      if (where === 'telemovel') {
        Alert.alert('Perfil guardado no telemóvel', 'Entra com o teu email no Perfil para o guardares na tua conta e os amigos o verem.');
      }
      router.back();
    } catch (e) {
      Alert.alert('Não foi possível guardar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const avatarUri = avatar?.uri ?? profile.avatarUrl;
  const bikeUri = bikePhoto?.uri ?? profile.bike?.photoUrl ?? null;

  return (
    <Screen>
      {!userId ? (
        <Banner tone="info" title="Ainda não entraste">
          <AppText color="textSecondary">O perfil fica guardado só neste telemóvel até entrares com o teu email.</AppText>
        </Banner>
      ) : null}

      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Escolher foto de perfil"
          onPress={() => choose([1, 1], setAvatar)}
          style={styles.avatarRing}
        >
          <View style={styles.avatar}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Ionicons name="person" size={56} color={colors.textMuted} />
            )}
          </View>
          <View style={styles.camera}>
            <Ionicons name="camera" size={20} color="#fff" />
          </View>
        </Pressable>
        <AppText variant="caption" color="textSecondary">
          Toca para escolher a tua foto
        </AppText>
      </View>

      <View style={{ gap: spacing.xs }}>
        <AppText variant="label" color="textSecondary">
          Nome
        </AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Como te chamam na estrada?"
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          style={styles.input}
          accessibilityLabel="Nome"
        />
      </View>

      <SectionHeader title="A minha mota" />
      <Card>
        <OptionPicker
          label="Marca"
          placeholder="Escolhe a marca"
          value={brand}
          options={bikeBrands}
          allowCustom
          onChange={(b) => {
            setBrand(b);
            if (b !== brand) setModel(null);
          }}
        />
        <OptionPicker
          label="Modelo"
          placeholder={brand ? 'Escolhe o modelo' : 'Escolhe primeiro a marca'}
          value={model}
          options={brand ? bikeModels(brand) : []}
          allowCustom
          disabled={!brand}
          onChange={setModel}
        />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="label" color="textSecondary">
              Ano
            </AppText>
            <TextInput
              value={year}
              onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))}
              placeholder={String(thisYear - 2)}
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={[styles.input, yearBad && { borderColor: colors.danger }]}
              accessibilityLabel="Ano da mota"
            />
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="label" color="textSecondary">
              Quilómetros
            </AppText>
            <TextInput
              value={km}
              onChangeText={(t) => setKm(t.replace(/\D/g, '').slice(0, 7))}
              placeholder="15000"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={styles.input}
              accessibilityLabel="Quilómetros da mota"
            />
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Escolher foto da mota"
          onPress={() => choose([16, 10], setBikePhoto)}
          style={({ pressed }) => [styles.bikePhoto, { opacity: pressed ? 0.85 : 1 }]}
        >
          {bikeUri ? (
            <Image source={{ uri: bikeUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <MaterialCommunityIcons name="motorbike" size={72} color={colors.textMuted} />
          )}
          <View style={styles.bikeBtn}>
            <Ionicons name="camera" size={18} color="#fff" />
            <AppText variant="label" style={{ color: '#fff' }}>
              {bikeUri ? 'Trocar foto da mota' : 'Adicionar foto da mota'}
            </AppText>
          </View>
        </Pressable>
      </Card>

      <GloveButton label="Guardar perfil" icon="save" size="hero" variant="success" loading={saving} onPress={save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatarRing: { width: 132, height: 132, borderRadius: 66, padding: 4, backgroundImage: gradients.primary, backgroundColor: colors.primary },
  avatar: {
    flex: 1,
    borderRadius: 64,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 3,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    ...typography.body,
  },
  bikePhoto: {
    height: 180,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  bikeBtn: {
    position: 'absolute',
    bottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
});
