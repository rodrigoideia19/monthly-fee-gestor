import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export interface PickImageResult {
  status: 'ok' | 'cancelled' | 'permission_denied' | 'error';
  dataUri?: string;
}

/**
 * Abre a galeria do dispositivo, permite recorte quadrado (1:1) e otimiza a imagem
 * para 192px JPEG em base64 para persistência fiável no AsyncStorage e backup JSON.
 */
export async function pickCustomSubscriptionImage(): Promise<PickImageResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permission_denied' };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: 'cancelled' };
    }

    const asset = result.assets[0];
    const context = ImageManipulator.manipulate(asset.uri);
    context.resize({ width: 192 });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.72,
      base64: true,
    });

    if (saved.base64) {
      return {
        status: 'ok',
        dataUri: `data:image/jpeg;base64,${saved.base64}`,
      };
    }

    return {
      status: 'ok',
      dataUri: saved.uri,
    };
  } catch (error) {
    console.warn('[imagePicker] Erro ao selecionar imagem:', error);
    return { status: 'error' };
  }
}
