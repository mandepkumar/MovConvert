import { Platform, Alert } from 'react-native';
import {
    PERMISSIONS,
    RESULTS,
    request,
    requestMultiple,
    openSettings,
} from 'react-native-permissions';

/**
 * Request photo/video library access for the current platform.
 * Returns true if granted, false otherwise.
 */
export async function requestMediaPermissions() {
    try {
        if (Platform.OS === 'ios') {
            const result = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
            if (result === RESULTS.GRANTED || result === RESULTS.LIMITED) {
                return true;
            }
            if (result === RESULTS.BLOCKED) {
                showBlockedAlert();
            }
            return false;
        }

        // Android
        const sdkVersion = Platform.Version;
        let perms;
        if (sdkVersion >= 33) {
            // Android 13+
            perms = [PERMISSIONS.ANDROID.READ_MEDIA_IMAGES, PERMISSIONS.ANDROID.READ_MEDIA_VIDEO];
        } else {
            perms = [PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE];
        }

        const results = await requestMultiple(perms);
        const allGranted = Object.values(results).every(r => r === RESULTS.GRANTED);
        if (!allGranted) {
            const blocked = Object.values(results).some(r => r === RESULTS.BLOCKED);
            if (blocked) {
                showBlockedAlert();
            }
        }
        return allGranted;
    } catch (err) {
        console.error('[Permissions] Error:', err);
        return false;
    }
}

function showBlockedAlert() {
    Alert.alert(
        'Permission Required',
        'Photo & video access is blocked. Please enable it in Settings to continue.',
        [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openSettings },
        ],
    );
}
