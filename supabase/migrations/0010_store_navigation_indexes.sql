CREATE INDEX IF NOT EXISTS idx_products_gender_category_status ON products(gender_id, category_id, status);
CREATE INDEX IF NOT EXISTS idx_pav_attribute_product_value ON product_attribute_values(attribute_id, product_id, attribute_value_id);
