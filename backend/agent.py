import json
import re
import os
from typing import List, Dict, Optional

class ProductAgent:
    def __init__(self, products_path: str, shops_path: str = None):
        self.products_path = products_path
        self.shops_path = shops_path
        self.products = self._load_products()
        self.shops = self._load_shops() if shops_path else []

    def _load_products(self) -> List[Dict]:
        try:
            with open(self.products_path, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading products: {e}")
            return []

    def _load_shops(self) -> List[Dict]:
        try:
            with open(self.shops_path, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading shops: {e}")
            return []

    def _parse_dimensions(self, specs: List[str]) -> Dict[str, float]:
        """
        Parses dimensions from spec strings like "Width: 95cm", "Height: 210cm".
        Returns a dict with 'width', 'height', 'depth' in cm.
        """
        dims = {}
        for spec in specs:
            lower_spec = spec.lower()
            # Regex to find number followed by cm/m
            match = re.search(r'(\d+(?:\.\d+)?)\s*(cm|m|mm)', lower_spec)
            if match:
                value = float(match.group(1))
                unit = match.group(2)
                
                # Normalize to cm
                if unit == 'm': value *= 100
                elif unit == 'mm': value /= 10
                
                if 'width' in lower_spec:
                    dims['width'] = value
                elif 'height' in lower_spec:
                    dims['height'] = value
                elif 'depth' in lower_spec or 'length' in lower_spec:
                    dims['depth'] = value
                elif 'capacity' in lower_spec: # Special case for fridge/washing machine
                     dims['capacity'] = value # Just store it, though not a dimension
        return dims

    def consult(self, width_cm: float, height_cm: float, depth_cm: float = 0) -> Dict:
        """
        Finds products that fit within the given dimensions.
        """
        recommendations = []
        TOLERANCE = 2.0 
        
        for product in self.products:
            dims = self._parse_dimensions(product.get('specs', []))
            
            prod_w = dims.get('width', 0)
            prod_h = dims.get('height', 0)
            prod_d = dims.get('depth', 0)
            
            score = 0
            reasons = []
            is_valid = True

            # Check Width Fit
            if width_cm > 0 and prod_w > 0:
                if prod_w <= (width_cm + TOLERANCE):
                    score += 1
                    if prod_w > (width_cm * 0.7):
                        score += 1
                        reasons.append(f"Fits width ({prod_w}cm)")
                else:
                    is_valid = False

            # Check Height Fit
            if height_cm > 0 and prod_h > 0 and is_valid:
                if prod_h <= (height_cm + TOLERANCE):
                    score += 1
                    if prod_h > (height_cm * 0.8):
                        reasons.append(f"Fits height ({prod_h}cm)")
                else:
                    is_valid = False

            # Check Depth Fit
            if depth_cm > 0 and prod_d > 0 and is_valid:
                if prod_d <= (depth_cm + TOLERANCE):
                    score += 1
                    if prod_d > (depth_cm * 0.7):
                        reasons.append(f"Fits depth ({prod_d}cm)")
                else:
                    is_valid = False

            if is_valid and score > 0:
                recommendations.append({
                    "product": product,
                    "score": score,
                    "reason": ", ".join(reasons)
                })

        # Sort by score (best fit first)
        recommendations.sort(key=lambda x: x['score'], reverse=True)
        
        # Generate Agent Message
        top_recs = recommendations[:3]
        count = len(top_recs)
        
        dims_str = f"{width_cm}cm width"
        if height_cm > 0: dims_str += f", {height_cm}cm height"
        if depth_cm > 0: dims_str += f", {depth_cm}cm depth"

        if count == 0:
            message = f"I couldn't find any products that fit: {dims_str}. Maybe try a larger area?"
        elif count == 1:
            prod_name = top_recs[0]['product']['name']
            message = f"I found one perfect match! The **{prod_name}** fits your space."
        else:
            message = f"I found {count} great options that fit your {width_cm}cm space!"

        return {
            "message": message,
            "recommendations": [r['product'] for r in top_recs]
        }

    def chat(self, user_message: str) -> Dict:
        """
        Simple keyword-based chat agent.
        """
        user_message_lower = user_message.lower()
        recommendations = []
        
        # Check for Dealer Inquiry
        # Pattern: "I am looking for [Product Name]. Can you provide..."
        print(f"DEBUG: Received message: {user_message_lower}")
        if "i am looking for" in user_message_lower:
            # Extract product name
            # Assuming format: "I am looking for {name}. Can you..."
            try:
                start_marker = "i am looking for "
                # Try multiple end markers or just take until the next sentence
                end_marker = ". can you"
                
                start_idx = user_message_lower.find(start_marker) + len(start_marker)
                end_idx = user_message_lower.find(end_marker)
                
                # If end marker not found, try just finding the first period
                if end_idx == -1:
                     end_idx = user_message_lower.find(".", start_idx)

                if start_idx != -1 and end_idx != -1:
                    product_name_query = user_message_lower[start_idx:end_idx].strip()
                    print(f"DEBUG: Extracted product name: '{product_name_query}'")
                    
                    # Find product
                    found_product = None
                    for p in self.products:
                        if p['name'].lower() == product_name_query:
                            found_product = p
                            break
                    
                    if found_product:
                        # Find shop for delivery time and phone
                        delivery_time = "3-5 business days" # Default
                        shop_phone = "" # Default empty (will open WA with no number)
                        
                        if self.shops:
                            for shop in self.shops:
                                if shop['id'] == found_product.get('shopId'):
                                    delivery_time = shop.get('deliveryTime', delivery_time)
                                    shop_phone = shop.get('phone', "")
                                    break
                        
                        # Construct Response
                        specs_list = "\n".join([f"- {s}" for s in found_product.get('specs', [])])
                        
                        response = (
                            f"Here are the details for **{found_product['name']}**:\n\n"
                            f"{found_product['description']}\n\n"
                            f"**Price:** ₹{found_product['price']:,}\n"
                            f"**Specifications:**\n{specs_list}\n\n"
                            f"**Delivery Time:** {delivery_time}\n\n"
                            f"Would you like to connect with a dealer or proceed with buying?"
                        )
                        
                        # Generate WhatsApp Link
                        wa_text = f"I am interested in {found_product['name']}."
                        # If phone exists, format: https://wa.me/NUMBER?text=...
                        # If not, format: https://wa.me/?text=...
                        wa_base = f"https://wa.me/{shop_phone}" if shop_phone else "https://wa.me/"
                        wa_link = f"{wa_base}?text={wa_text.replace(' ', '%20')}"

                        return {
                            "message": response,
                            "recommendations": [found_product],
                            "options": [
                                {
                                    "label": "Connect with Dealer",
                                    "action": "link",
                                    "url": wa_link
                                },
                                {
                                    "label": "Need Further Info",
                                    "action": "message",
                                    "text": f"Tell me more about {found_product['name']}"
                                }
                            ]
                        }
            except Exception as e:
                print(f"Error parsing dealer inquiry: {e}")

        # Keywords mapping
        keywords = {
            "door": ["door", "security", "entrance", "wood", "metal"],
            "tv": ["tv", "television", "screen", "4k", "smart"],
            "fridge": ["fridge", "refrigerator", "cooling", "freezer"],
            "washing": ["washing", "laundry", "clean", "clothes"],
            "ac": ["ac", "air conditioner", "cooling", "summer"],
            "cooler": ["cooler", "air cooler", "portable"]
        }
        
        found_category = None
        
        # Check for keywords
        for category, tags in keywords.items():
            if any(tag in user_message_lower for tag in tags):
                found_category = category
                break
        
        if found_category:
            # Filter products by category/keyword
            for product in self.products:
                p_str = (product['name'] + " " + product['description']).lower()
                if found_category in p_str or any(tag in p_str for tag in keywords[found_category]):
                    recommendations.append(product)
            
            if recommendations:
                return {
                    "message": f"I found these {found_category} options related to your search:",
                    "recommendations": recommendations[:3]
                }
        
        
        # Check for general product queries (e.g., "what products are available")
        general_queries = ["what products", "show products", "available products", "what do you have", "what can i buy", "list products", "list the products", "list product"]
        if any(query in user_message_lower for query in general_queries):
            # Return shop selection options
            shop_options = []
            if self.shops:
                for shop in self.shops:
                    shop_options.append({
                        "label": shop['name'],
                        "action": "message",
                        "text": f"Show me products from {shop['name']}"
                    })
            
            return {
                "message": "I'd be happy to show you our products! Which shop would you like to browse?",
                "recommendations": [],
                "options": shop_options if shop_options else []
            }
        
        # Check if user selected a shop
        shop_query_patterns = ["show me products from", "products from"]
        for pattern in shop_query_patterns:
            if pattern in user_message_lower:
                shop_name_query = user_message_lower.split(pattern)[-1].strip()
                # Find products from this shop
                shop_products = []
                target_shop_id = None
                
                if self.shops:
                    for shop in self.shops:
                        if shop['name'].lower() in shop_name_query:
                            target_shop_id = shop['id']
                            break
                
                if target_shop_id:
                    for product in self.products:
                        if product.get('shopId') == target_shop_id:
                            shop_products.append(product)
                    
                    if shop_products:
                        return {
                            "message": f"Here are the products available:",
                            "recommendations": shop_products
                        }
        
        # Fallback for generic queries
        if "hello" in user_message_lower or "hi" in user_message_lower:
            return {
                "message": "Hello! I can help you find products. Try asking for 'doors', 'TVs', or 'fridges'.",
                "recommendations": []
            }
            
        # If we couldn't match a category, we shouldn't show random products 
        # because they aren't "related" to the user's query (e.g. Laptop -> Door).
        return {
            "message": "Sorry! I couldn't find any products related to your search. Try asking for 'doors', 'appliances', or 'electronics'.",
            "recommendations": []
        }

    def get_placement_advice(self, product_name: str, specs: List[str]) -> str:
        """
        Generates placement advice based on product type and specs.
        """
        name_lower = product_name.lower()
        dims = self._parse_dimensions(specs)
        
        advice = []
        
        # Category specific advice
        if "door" in name_lower:
            advice.append("Ensure the wall opening is square.")
            if 'width' in dims:
                advice.append(f"You need at least {dims['width'] + 2}cm width for the frame.")
            advice.append("Check for swing clearance.")
            
        elif "fridge" in name_lower or "refrigerator" in name_lower:
            advice.append("Allow 5cm gap at the back for ventilation.")
            if 'width' in dims:
                advice.append(f"Make sure you have {dims['width'] + 10}cm width to open doors fully.")
                
        elif "tv" in name_lower:
            advice.append("Optimal viewing distance is 1.5x the screen size.")
            advice.append("Check for glare from windows.")
            
        elif "washing" in name_lower:
            advice.append("Ensure water inlet and drain are within 1 meter.")
            advice.append("Surface must be perfectly level to avoid vibration.")
            
        elif "ac" in name_lower:
            advice.append("Outdoor unit needs good airflow.")
            advice.append("Indoor unit should be 15cm below ceiling.")
            
        else:
            advice.append("Check that it fits through your doorways!")
            if 'width' in dims and 'depth' in dims:
                advice.append(f"Footprint: {dims['width']}cm x {dims['depth']}cm.")

        return " ".join(advice)
