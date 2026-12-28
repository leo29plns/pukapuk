import play from "@tabler/icons/filled/player-play.svg?raw";
import starFilled from "@tabler/icons/filled/star.svg?raw";
import alert from "@tabler/icons/outline/alert-triangle.svg?raw";
import sort from "@tabler/icons/outline/arrows-sort.svg?raw";
import check from "@tabler/icons/outline/check.svg?raw";
import back from "@tabler/icons/outline/chevron-left.svg?raw";
import forward from "@tabler/icons/outline/chevron-right.svg?raw";
import more from "@tabler/icons/outline/dots.svg?raw";
import download from "@tabler/icons/outline/download.svg?raw";
import show from "@tabler/icons/outline/eye.svg?raw";
import hide from "@tabler/icons/outline/eye-off.svg?raw";
import info from "@tabler/icons/outline/info-circle.svg?raw";
import photo from "@tabler/icons/outline/library-photo.svg?raw";
import logout from "@tabler/icons/outline/logout.svg?raw";
import map from "@tabler/icons/outline/map-2.svg?raw";
import rename from "@tabler/icons/outline/pencil.svg?raw";
import addPhoto from "@tabler/icons/outline/photo-plus.svg?raw";
import cover from "@tabler/icons/outline/photo-star.svg?raw";
import plus from "@tabler/icons/outline/plus.svg?raw";
import qrcode from "@tabler/icons/outline/qrcode.svg?raw";
import retry from "@tabler/icons/outline/refresh.svg?raw";
import star from "@tabler/icons/outline/star.svg?raw";
import trash from "@tabler/icons/outline/trash.svg?raw";
import user from "@tabler/icons/outline/user.svg?raw";
import users from "@tabler/icons/outline/users.svg?raw";
import sound from "@tabler/icons/outline/volume.svg?raw";
import muted from "@tabler/icons/outline/volume-off.svg?raw";
import close from "@tabler/icons/outline/x.svg?raw";

/** On its own, so that a browser script does not bring every icon. */
export { close as closeIcon };

/** Inline SVG sources, named after their meaning in the interface. */
export const icons = {
  "add-photo": addPhoto,
  alert,
  back,
  check,
  close,
  cover,
  download,
  forward,
  hide,
  info,
  logout,
  map,
  more,
  muted,
  photo,
  play,
  plus,
  qrcode,
  rename,
  retry,
  show,
  sort,
  sound,
  star,
  "star-filled": starFilled,
  trash,
  user,
  users,
};

/** Name of an available icon. */
export type IconName = keyof typeof icons;
