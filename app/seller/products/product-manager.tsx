"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase-browser";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  status: string;
  created_at: string;
  admin_note: string | null;
};

export default function ProductManager({
  sellerId,
  initialProducts,
  loadError
}: {
  sellerId: string;
  initialProducts: Product[];
  loadError: string;
}) {
  const supabase = createClient();
  const [products, setProducts] = useState(initialProducts);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [image, setImage] = useState<File | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!image) {
      setMessage("Please choose a product image.");
      return;
    }
    if (!image.type.startsWith("image/") || !["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
      setMessage("Use a JPG, PNG or WEBP image.");
      return;
    }
    if (image.size > 5 * 1024 * 1024) {
      setMessage("The image must be 5 MB or smaller.");
      return;
    }
    const numericPrice = Number(price);
    const numericStock = Number(stock);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isInteger(numericStock) || numericStock < 0) {
      setMessage("Enter a valid price and a whole-number stock quantity.");
      return;
    }

    setBusy(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Your session has expired. Please sign in again.");

      const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
      const imagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(imagePath, image, { contentType: image.type, upsert: false });
      if (uploadError) throw uploadError;

      const { data: publicUrl } = supabase.storage.from("product-images").getPublicUrl(imagePath);
      const { data: created, error: insertError } = await supabase
        .from("products")
        .insert({
          seller_id: sellerId,
          name: name.trim(),
          description: description.trim(),
          category: category.trim(),
          price: numericPrice,
          stock: numericStock,
          state: state.trim(),
          city: city.trim(),
          image_url: publicUrl.publicUrl,
          status: "pending"
        })
        .select("id,name,category,price,stock,status,created_at,admin_note")
        .single();

      if (insertError) {
        // Avoid leaving an unused public image behind if the product insert is rejected.
        await supabase.storage.from("product-images").remove([imagePath]);
        throw insertError;
      }

      setProducts(current => [created as Product, ...current]);
      setName(""); setDescription(""); setCategory(""); setPrice(""); setStock("1");
      setState(""); setCity(""); setImage(null);
      const fileInput = document.getElementById("product-image") as HTMLInputElement | null;
      if (fileInput) fileInput.value = "";
      setMessage("Product submitted successfully. It is pending admin approval.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <section className="panel">
      <h2>Add a product</h2>
      <p className="muted">Use clear product photos and accurate descriptions. Images must be JPG, PNG or WEBP and no larger than 5 MB.</p>
      <form className="formgrid" onSubmit={submit}>
        <div className="field"><label htmlFor="product-name">Product name</label><input id="product-name" value={name} onChange={e=>setName(e.target.value)} required maxLength={120}/></div>
        <div className="field"><label htmlFor="product-category">Category</label><input id="product-category" value={category} onChange={e=>setCategory(e.target.value)} placeholder="Fashion, electronics, home..." required maxLength={80}/></div>
        <div className="field"><label htmlFor="product-price">Price (NGN ₦)</label><input id="product-price" type="number" min="1" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required/></div>
        <div className="field"><label htmlFor="product-stock">Available stock</label><input id="product-stock" type="number" min="0" step="1" value={stock} onChange={e=>setStock(e.target.value)} required/></div>
        <div className="field"><label htmlFor="product-state">State</label><input id="product-state" value={state} onChange={e=>setState(e.target.value)} placeholder="Rivers" required/></div>
        <div className="field"><label htmlFor="product-city">City</label><input id="product-city" value={city} onChange={e=>setCity(e.target.value)} placeholder="Port Harcourt" required/></div>
        <div className="field wide"><label htmlFor="product-description">Product description</label><textarea id="product-description" value={description} onChange={e=>setDescription(e.target.value)} required maxLength={3000}/></div>
        <div className="field wide"><label htmlFor="product-image">Product image</label><input id="product-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImage(e.target.files?.[0] || null)} required/></div>
        <button className="button wide" disabled={busy}>{busy ? "Submitting product…" : "Submit for admin approval"}</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </section>

    <section className="panel">
      <h2>My product listings</h2>
      {loadError && <p className="muted">Could not load listings: {loadError}</p>}
      {!products.length ? <div className="empty">You have not submitted any products yet.</div> :
        <div className="tablewrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Review status</th></tr></thead>
          <tbody>{products.map(product=><tr key={product.id}>
            <td>{product.name}{product.admin_note ? <div className="muted">Admin note: {product.admin_note}</div> : null}</td>
            <td>{product.category}</td>
            <td>₦{Number(product.price).toLocaleString("en-NG", {minimumFractionDigits:2})}</td>
            <td>{product.stock}</td>
            <td><span className="tag">{product.status}</span></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </>;
}
