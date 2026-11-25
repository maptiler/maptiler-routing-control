const POSITION_OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 };

/** Why the device's location did not come: the browser refused it, or the device could not find itself in time. */
export type DeviceLocationFailure = "blocked" | "unavailable";

/** Whether the page can be told where the device is at all. Outside a secure context browsers refuse every time. */
export function canLocateDevice(): boolean {
  return window.isSecureContext && "geolocation" in navigator;
}

/** Whether the browser was told not to say where the device is, as far as it lets on before being asked. */
export async function isDeviceLocationBlocked(): Promise<boolean> {
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state === "denied";
  } catch {
    // No Permissions API, or one that does not answer for geolocation, as on iOS 16.
    return false;
  }
}

/** Where the device is, asked once. */
export function locateDevice(onPosition: (position: GeolocationPosition) => void, onFailure: (failure: DeviceLocationFailure, error: GeolocationPositionError) => void) {
  navigator.geolocation.getCurrentPosition(
    onPosition,
    (error) => {
      onFailure(error.code === GeolocationPositionError.PERMISSION_DENIED ? "blocked" : "unavailable", error);
    },
    POSITION_OPTIONS,
  );
}
