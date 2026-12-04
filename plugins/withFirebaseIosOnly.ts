// Firebase's plugin sets up both platforms and fails an Android prebuild that has no Firebase
// file, so this drops the Android half.
import withFirebase from '@react-native-firebase/app/app.plugin.js';
import type { ConfigPlugin, ExportedConfig } from 'expo/config-plugins';

const withFirebaseIosOnly: ConfigPlugin = (config: ExportedConfig) => {
  const android = { ...config.mods?.android };
  const result: ExportedConfig = withFirebase(config, {});
  result.mods = { ...result.mods, android };
  return result;
};

export default withFirebaseIosOnly;
