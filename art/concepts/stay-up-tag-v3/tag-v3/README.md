# Stay Up! • Furniture pass

Use layout.json as a replacement. Coordinates are absolute world pixels. Draw layers first, then objects for the static preview. Run node render.js here with ImageMagick convert installed. For gameplay, sort players and props by feet and footprint bottoms, keeping the pot attached to its table.

All 24 solid props have world-space footprint rectangles. Use blocksMovement for foot collisions and blocksSight for sight rays. The sofa, bathtub and washer pair provide cover. Beds and desk are movement-only. floors.json contains floor rectangles [x,y,width,height]. Use their union before applying player clearance. These proposals require engine integration.

The original meeting-pot.png remains at (1550,2478), center (1594,2522). The pot draws after the table. Its parentId is a link, not a coordinate transform. The call-meeting interaction uses a suggested front approach point (1594,2720) and radius 90 in world pixels. Measure from player feet. Do not use pot center for interaction distance. If moving the table, translate its footprint, pot, marker and interaction point together.

Run node check.js to regenerate standing-points.json. The test uses a 4 px grid with a conservative 6-cell margin per side for an estimated 48 px square footprint. Four-way movement starts at the meeting interaction point and checks all opening centers and one point 44 px north of every solid footprint. It does not simulate visibility, other players or network movement.
