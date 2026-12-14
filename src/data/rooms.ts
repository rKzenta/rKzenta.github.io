import { barBack } from "./scenes";

/*
 * The bar's rooms, side by side on one strip (`Rooms`): the arcade corner on the left, the bar itself. The camera
 * turns between them; on phones, where a third of a wall fits, each room has views to look around, and the views run
 * on across rooms.
 */

export const ROOMS = ["arcade", "bar"] as const;
export type RoomId = (typeof ROOMS)[number];

/** Per room: the part of the wall each phone view centers (percent of its width), left to right. */
export const ROOM_VIEWS: Record<RoomId, readonly number[]> = {
  // the sofa and the recess, the cabinets, the vending machine and the drink rail
  arcade: [20, 58, 82],
  // the window, her, the display shelf, the TV and the board
  bar: [12, barBack.bartender.x, barBack.shelves.x, 88],
};

/** Where a room's phone view starts when you walk into it from a neighbour. */
export const ENTRY_VIEW = (room: RoomId, fromLeft: boolean) => (fromLeft ? 0 : ROOM_VIEWS[room].length - 1);

/** The bar's view of her, where every visit starts. */
export const HOME_VIEW = 1;
