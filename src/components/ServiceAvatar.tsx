import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getPresetById } from '../data/presets';
import { CATEGORY_META, COLORS } from '../theme/colors';
import type { SubscriptionCategory } from '../types/subscription';

interface ServiceAvatarProps {
  category: SubscriptionCategory;
  presetId?: string;
  customImage?: string;
  size?: number;
}

export const ServiceAvatar: React.FC<ServiceAvatarProps> = ({
  category,
  presetId,
  customImage,
  size = 44,
}) => {
  const radius = Math.round(size * 0.32);

  // 1. Foto personalizada tem prioridade máxima
  if (customImage) {
    return (
      <Image
        source={{ uri: customImage }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
        ]}
        resizeMode="cover"
      />
    );
  }

  // 2. Emblema da marca predefinida
  const preset = getPresetById(presetId);
  if (preset) {
    const monogramLen = preset.monogram?.length ?? 0;
    const fontSize =
      monogramLen <= 1
        ? Math.round(size * 0.45)
        : monogramLen === 2
          ? Math.round(size * 0.36)
          : monogramLen === 3
            ? Math.round(size * 0.28)
            : Math.round(size * 0.24);

    return (
      <View
        style={[
          styles.box,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: preset.brandBg,
          },
        ]}
      >
        {preset.monogram ? (
          <Text
            style={[
              styles.monogram,
              { color: preset.brandFg, fontSize },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {preset.monogram}
          </Text>
        ) : (
          <Ionicons
            name={preset.icon ?? 'apps'}
            size={Math.round(size * 0.48)}
            color={preset.brandFg}
          />
        )}
      </View>
    );
  }

  // 3. Ícone de categoria por defeito
  const categoryMeta = CATEGORY_META[category];
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: categoryMeta.bg,
        },
      ]}
    >
      <Ionicons
        name={categoryMeta.icon}
        size={Math.round(size * 0.48)}
        color={categoryMeta.color}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  monogram: {
    fontWeight: '900',
    letterSpacing: -0.4,
    paddingHorizontal: 3,
  },
});
