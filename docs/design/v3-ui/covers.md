# 商品演示配图

内置 image_gen 生成一张 6 × 6 商品图集，按种子的 SKU 顺序逐格导出为 [36 个本地 WebP](../../../src/mocks/products/covers/)，合计 177140 字节。它们是生成的写实示意图，未经供应商核验。只供 Mock 使用。未调用外部生成 CLI。上传校验和正式业务数据未改。

## 生成提示词

```text
Product photography sprite sheet for a retail inventory. Square canvas, STRICT 6 columns by 6 rows equal square grid, exactly 36 different studio product photos, one centered isolated product per square, no grid lines or margins between squares. Consistent very pale light cool grey studio seamless background across the entire canvas. Objects fill 78% of their respective squares with clear space on all sides. Premium realistic e-commerce thumbnail photography with soft grounding shadows and tactile details, clear distinct silhouettes, tasteful natural colors, slight 3/4 perspective. No labels, no text, no logos, no people. Order must be exact, LEFT TO RIGHT in every row.
Row 1: oatmeal desktop organizer with compartments; white compact GaN charger with prongs; navy hardcover graph notebook; steel insulated travel coffee tumbler with black lid; olive travel duffel bag; walnut desk monitor riser shelf.
Row 2: magnetic fabric cable clips; brown cork desk mat partly rolled; white ceramic pour-over coffee dripper on glass jug; blue zip mesh document pouch; pale aqua candle glass with wick; set of three gray travel packing cubes.
Row 3: aluminium laptop stand; coiled braided blue USB-C cable; a matching set of black gel pens; three glass jars bamboo lids; linen laundry hamper; graphite hard shell zip gadget case.
Row 4: folding cell phone stand; adjustable black footrest; recycled brown paper weekly planner; rolled sage green silicone placemat; folded ivory knit blanket; navy toiletry bag.
Row 5: slim silver multi-port USB-C hub; black metal under-desk cable tray; roll of sticker labels; dark walnut long spoon; amber reed diffuser bottle with reeds; colorful suitcase wheel silicone rings.
Row 6: compact wireless numeric keypad; oak desktop file sorter; magnetic weekly whiteboard with faint grid; glass cold brew iced tea pitcher; beige foldable storage box with lid; mini electronic luggage scale with strap.
```
