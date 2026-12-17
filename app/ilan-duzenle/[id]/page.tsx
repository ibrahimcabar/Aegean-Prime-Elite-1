
"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { useParams, useRouter } from "next/navigation";
import LocationSelector, {
  emptyLocation,
  type LocationValue,
} from "../../../components/LocationSelector";
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
);

type Property = {
  id: number;
  title: string;
  owner_id: string;
  status: string;
  property_type: string | null;
  country: string | null;
country_code: string | null;
state_code: string | null;
state_name: string | null;
city: string | null;
city_code: string | null;
district: string | null;
  street_address: string | null;
  price: number | null;
  currency: string | null;
  area_sqm: number | null;
  beds: number | null;
  description: string | null;
  image: string | null;
};

type PropertyImage = {
  id: number;
  image_url: string;
  sort_order: number | null;
};

export default function EditPropertyPage() {
  const router = useRouter();
  const params = useParams();
  const propertyId = Number(params.id);
  const savingRef = useRef(false);

  const [property, setProperty] =
    useState<Property | null>(null);
const [location, setLocation] =
  useState<LocationValue>({ ...emptyLocation });

const [locationChanged, setLocationChanged] =
  useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [existingImages, setExistingImages] =
    useState<PropertyImage[]>([]);

  const [newPhotos, setNewPhotos] =
    useState<File[]>([]);

  const [photoPreviews, setPhotoPreviews] =
    useState<string[]>([]);

  const [photosLoading, setPhotosLoading] =
    useState(true);

  const [photoError, setPhotoError] = useState("");
  const [galleryError, setGalleryError] = useState("");
  const [uploadProgress, setUploadProgress] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProperty() {
      try {
        if (
          !Number.isSafeInteger(propertyId) ||
          propertyId <= 0
        ) {
          throw new Error("Invalid property ID.");
        }

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (authError || !user) {
          router.replace("/giris");
          return;
        }

        const { data, error: propertyError } =
          await supabase
            .from("properties")
            .select(
  "id,title,owner_id,status,property_type,country,country_code,state_code,state_name,city,city_code,district,street_address,price,currency,area_sqm,beds,description,image"
)
            .eq("id", propertyId)
            .eq("owner_id", user.id)
            .maybeSingle();

        if (cancelled) return;

        if (propertyError || !data) {
          throw new Error(
            "Property not found or access denied."
          );
        }

        setProperty(data);
setLocation({
  countryCode: data.country_code || "",
  countryName: data.country || "",
  stateCode: data.state_code || "",
  stateName: data.state_name || "",
  city: data.city || "",
  district: data.district || "",
});

setLocationChanged(false);
        const { data: images, error: imagesError } =
          await supabase
            .from("property_images")
            .select("id,image_url,sort_order")
            .eq("property_id", propertyId)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });

        if (cancelled) return;

        if (imagesError) {
          setGalleryError(
            "Existing photos could not be loaded."
          );
        } else {
          setExistingImages(images ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Property could not be loaded."
          );
        }
      } finally {
        if (!cancelled) {
          setPhotosLoading(false);
          setLoading(false);
        }
      }
    }

    loadProperty();

    return () => {
      cancelled = true;
    };
  }, [propertyId, router]);

  useEffect(() => {
    const urls = newPhotos.map((photo) =>
      URL.createObjectURL(photo)
    );

    setPhotoPreviews(urls);

    return () => {
      urls.forEach((url) =>
        URL.revokeObjectURL(url)
      );
    };
  }, [newPhotos]);

  function updateProperty<K extends keyof Property>(
    key: K,
    value: Property[K]
  ) {
    if (savingRef.current) return;

    setProperty((previous) =>
      previous
        ? { ...previous, [key]: value }
        : previous
    );

    setSaveError("");
    setSaveSuccess("");
  }
function updateLocation(value: LocationValue) {
  if (savingRef.current) return;

  setLocation(value);
  setLocationChanged(true);

  setSaveError("");
  setSaveSuccess("");
}
  function handlePhotoSelection(
    files: FileList | null
  ) {
    if (!files || savingRef.current) return;

    setPhotoError("");
    setSaveError("");
    setSaveSuccess("");

    const selected = Array.from(files);

    if (newPhotos.length + selected.length > 20) {
      setPhotoError(
        "You can add up to 20 new photos."
      );
      return;
    }

    for (const file of selected) {
      if (
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
        ].includes(file.type)
      ) {
        setPhotoError(
          "Please select JPG, PNG or WEBP images."
        );
        return;
      }

      if (
        file.size === 0 ||
        file.size > 10 * 1024 * 1024
      ) {
        setPhotoError(
          "Each photo must be between 1 byte and 10 MB."
        );
        return;
      }
    }

    setNewPhotos((previous) => [
      ...previous,
      ...selected,
    ]);
  }

  function removeNewPhoto(index: number) {
    if (savingRef.current) return;

    setNewPhotos((previous) =>
      previous.filter((_, i) => i !== index)
    );

    setPhotoError("");
    setSaveError("");
  }

  async function uploadNewPhotos(userId: string) {
    const uploadedUrls: string[] = [];

    for (let i = 0; i < newPhotos.length; i++) {
      const photo = newPhotos[i];

      setUploadProgress(
        `Uploading photo ${i + 1} of ${newPhotos.length}...`
      );

      const extension =
        photo.type === "image/png"
          ? "png"
          : photo.type === "image/webp"
          ? "webp"
          : "jpg";

      const filePath =
        `${userId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } =
        await supabase.storage
          .from("property-images")
          .upload(filePath, photo, {
            contentType: photo.type,
            upsert: false,
          });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("property-images")
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  }

  async function saveProperty() {
    if (!property || savingRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    setUploadProgress("");

    let pendingDetailsSaved = false;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/giris");
        return;
      }

      if (property.owner_id !== user.id) {
        throw new Error("Access denied.");
      }

      if (
        !["pending", "active"].includes(
          property.status
        )
      ) {
        throw new Error(
          "This property cannot currently be edited."
        );
      }

      if (
        !property.title.trim() ||
        property.title.trim().length > 200
      ) {
        throw new Error(
          "Property title must be between 1 and 200 characters."
        );
      }
if (locationChanged) {
  if (!location.countryCode || !location.countryName) {
    throw new Error("Please select a country.");
  }

  if (
    location.countryCode === "TR" &&
    !location.stateCode
  ) {
    throw new Error("Please select a province.");
  }

  if (!location.city.trim()) {
    throw new Error("Please select a city.");
  }
}
      if (
        property.price !== null &&
        (
          !Number.isFinite(property.price) ||
          property.price < 0
        )
      ) {
        throw new Error("Please enter a valid price.");
      }

      if (
        property.area_sqm !== null &&
        (
          !Number.isFinite(property.area_sqm) ||
          property.area_sqm < 0
        )
      ) {
        throw new Error("Please enter a valid area.");
      }

      if (
        property.beds !== null &&
        (
          !Number.isInteger(property.beds) ||
          property.beds < 0 ||
          property.beds > 1000
        )
      ) {
        throw new Error(
          "Please enter a valid bedroom count."
        );
      }

      if (
        newPhotos.length > 0 &&
        (photosLoading || galleryError || photoError)
      ) {
        throw new Error(
          "Please resolve the photo error before saving."
        );
      }

      const {
        data: currentProperty,
        error: currentError,
      } = await supabase
        .from("properties")
        .select("id,status,owner_id")
        .eq("id", propertyId)
        .eq("owner_id", user.id)
        .maybeSingle();

      if (currentError || !currentProperty) {
        throw new Error(
          "Property access could not be verified."
        );
      }

      if (currentProperty.status !== property.status) {
        throw new Error(
          "Property status has changed. Please refresh the page."
        );
      }

      const propertyChanges = {
        title: property.title.trim(),
        property_type: property.property_type,
        country: locationChanged
  ? location.countryName
  : property.country,

country_code: locationChanged
  ? location.countryCode
  : property.country_code,

state_code: locationChanged
  ? location.stateCode || null
  : property.state_code,

state_name: locationChanged
  ? location.stateName || null
  : property.state_name,

city: locationChanged
  ? location.city
  : property.city,

city_code: locationChanged
  ? null
  : property.city_code,

district: locationChanged
  ? location.district || null
  : property.district,
        street_address: property.street_address,
        price: property.price,
        currency: property.currency,
        area_sqm: property.area_sqm,
        beds: property.beds,
        description: property.description,
        image: property.image,
      };

      if (property.status === "active") {
        const { data: requests, error: requestError } =
          await supabase
            .from("property_edit_requests")
            .select("id")
            .eq("property_id", propertyId)
            .eq("status", "pending")
            .limit(1);

        if (requestError) throw requestError;

        if (requests?.length) {
          throw new Error(
            "This property already has a pending edit request."
          );
        }

        const uploadedImageUrls =
          await uploadNewPhotos(user.id);

        setUploadProgress(
          "Submitting changes for approval..."
        );

        const proposedChanges = Object.fromEntries(
  Object.entries({
    ...propertyChanges,
    additional_images: uploadedImageUrls,
  }).filter(([key, value]) => {
    const locationKeys = [
      "country",
      "country_code",
      "state_code",
      "state_name",
      "city",
      "city_code",
      "district",
    ];

    if (locationKeys.includes(key)) {
      return locationChanged;
    }

    return value !== null;
  })
);

        const { error: insertError } =
          await supabase
            .from("property_edit_requests")
            .insert({
              property_id: propertyId,
              requested_by: user.id,
              status: "pending",
              proposed_changes: proposedChanges,
            });

        if (insertError) {
          if (insertError.code === "23505") {
            throw new Error(
              "This property already has a pending edit request."
            );
          }

          throw insertError;
        }

        setSaveSuccess(
          "Your changes have been submitted for admin approval."
        );
      } else {
        const uploadedImageUrls =
          await uploadNewPhotos(user.id);

        setUploadProgress("Saving property...");

        const { data: updatedRows, error: updateError } =
          await supabase
            .from("properties")
            .update(propertyChanges)
            .eq("id", propertyId)
            .eq("owner_id", user.id)
            .eq("status", "pending")
            .select("id");

        if (updateError) throw updateError;

        if (!updatedRows || updatedRows.length !== 1) {
          throw new Error(
            "Property could not be updated."
          );
        }

        pendingDetailsSaved = true;

        if (uploadedImageUrls.length > 0) {
          const {
            data: latestImages,
            error: latestError,
          } = await supabase
            .from("property_images")
            .select("sort_order")
            .eq("property_id", propertyId);

          if (latestError) throw latestError;

          const nextSortOrder =
            Math.max(
              -1,
              ...(latestImages ?? []).map(
                (img) => img.sort_order ?? -1
              )
            ) + 1;

          const {
            data: addedImages,
            error: imagesError,
          } = await supabase
            .from("property_images")
            .insert(
              uploadedImageUrls.map((url, index) => ({
                property_id: propertyId,
                image_url: url,
                sort_order: nextSortOrder + index,
              }))
            )
            .select("id,image_url,sort_order");

          if (imagesError) throw imagesError;

          setExistingImages((previous) => [
            ...previous,
            ...(addedImages ?? []),
          ]);
        }

        setSaveSuccess(
          "Pending property updated successfully."
        );
      }

      setNewPhotos([]);
      setPhotoPreviews([]);
      setPhotoError("");
    } catch (err) {
      console.error("Property update error:", err);

      setSaveError(
        pendingDetailsSaved
          ? "Property details were saved, but the photo update could not be confirmed. Refresh the page before trying again."
          : err instanceof Error
          ? err.message
          : "Failed to save property changes. Refresh the page before retrying."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
      setUploadProgress("");
    }
  }

  const inputStyle = {
    width: "100%",
    padding: 12,
    marginTop: 8,
    border: "1px solid #d8d3c9",
    borderRadius: 8,
    background: "#fff",
    fontSize: 15,
    color: "#20201d",
    boxSizing: "border-box" as const,
  };

  const labelStyle = {
    display: "block",
    marginTop: 20,
    fontWeight: 600,
  } as const;

  const galleryStyle = {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(min(100%, 130px), 1fr))",
    gap: 12,
    marginTop: 12,
  };

  const imageStyle = {
    width: "100%",
    height: 150,
    objectFit: "cover" as const,
    borderRadius: 8,
  };

  if (loading) {
    return (
      <main style={{ padding: 30 }}>
        Loading...
      </main>
    );
  }

  if (error || !property) {
    return (
      <main style={{ padding: 30 }}>
        <p>{error || "Property not found."}</p>
      </main>
    );
  }

  const canEdit = ["active", "pending"].includes(
    property.status
  );

  return (
    <main
      style={{
        padding: "30px 18px",
        maxWidth: 900,
        margin: "0 auto",
        color: "#20201d",
      }}
    >
      <button
        type="button"
        disabled={saving}
        onClick={() => router.push("/panel")}
        style={{
          background: "transparent",
          border: "none",
          color: "#947748",
          cursor: "pointer",
          padding: 0,
          fontWeight: 600,
        }}
      >
        ← Back to Dashboard
      </button>

      <h1 style={{ marginBottom: 8 }}>
        Edit Property
      </h1>

      <p style={{ color: "#777" }}>
        Manage your property details and gallery.
      </p>

      <div
        style={{
          padding: 14,
          background: "#f7f5f0",
          borderRadius: 10,
          marginTop: 20,
        }}
      >
        Property #{property.id} · Status:{" "}
        <strong>{property.status.toUpperCase()}</strong>
      </div>

      <fieldset
        disabled={saving || !canEdit}
        style={{
          border: "none",
          padding: 0,
          margin: 0,
          minWidth: 0,
        }}
      >
        <label
          htmlFor="property-title"
          style={labelStyle}
        >
          Property Title
        </label>

        <input
          id="property-title"
          value={property.title ?? ""}
          maxLength={200}
          onChange={(e) =>
            updateProperty("title", e.target.value)
          }
          style={inputStyle}
        />

        <label
          htmlFor="property-price"
          style={labelStyle}
        >
          Property Price
        </label>

        <input
          id="property-price"
          type="number"
          min="0"
          step="any"
          value={property.price ?? ""}
          onChange={(e) =>
            updateProperty(
              "price",
              e.target.value === ""
                ? null
                : Number(e.target.value)
            )
          }
          style={inputStyle}
        />

        <label
          htmlFor="property-currency"
          style={labelStyle}
        >
          Currency
        </label>

        <select
          id="property-currency"
          value={property.currency ?? ""}
          onChange={(e) =>
            updateProperty(
              "currency",
              e.target.value || null
            )
          }
          style={inputStyle}
        >
          <option value="">Select Currency</option>
          <option value="EUR">EUR (€)</option>
          <option value="USD">USD ($)</option>
          <option value="TRY">TRY (₺)</option>
        </select>

        <div style={{ marginTop: 24 }}>
  <h3 style={{ color: "#947748", marginBottom: 12 }}>
    Property Location
  </h3>

  {!locationChanged && (
    <p style={{
      fontSize: 13,
      color: "#777",
      marginBottom: 12,
    }}>
      Current location:{" "}
      {[
        property.country,
        property.city,
        property.district,
      ].filter(Boolean).join(" / ")}
    </p>
  )}

  <LocationSelector
    language="en"
    value={location}
    onChange={updateLocation}
  />
</div>
        <label
          htmlFor="property-address"
          style={labelStyle}
        >
          Street Address
        </label>

        <input
          id="property-address"
          value={property.street_address ?? ""}
          maxLength={500}
          onChange={(e) =>
            updateProperty(
              "street_address",
              e.target.value
            )
          }
          style={inputStyle}
        />

        <label
          htmlFor="property-type"
          style={labelStyle}
        >
          Property Type
        </label>

        <select
          id="property-type"
          value={property.property_type ?? ""}
          onChange={(e) =>
            updateProperty(
              "property_type",
              e.target.value || null
            )
          }
          style={inputStyle}
        >
          <option value="">Select Property Type</option>
          <option value="Apartment">Apartment</option>
          <option value="Villa">Villa</option>
          <option value="Land">Land</option>
          <option value="Commercial">Commercial</option>
        </select>

        <label
          htmlFor="property-area"
          style={labelStyle}
        >
          Area (m²)
        </label>

        <input
          id="property-area"
          type="number"
          min="0"
          step="any"
          value={property.area_sqm ?? ""}
          onChange={(e) =>
            updateProperty(
              "area_sqm",
              e.target.value === ""
                ? null
                : Number(e.target.value)
            )
          }
          style={inputStyle}
        />

        <label
          htmlFor="property-beds"
          style={labelStyle}
        >
          Bedrooms
        </label>

        <input
          id="property-beds"
          type="number"
          min="0"
          max="1000"
          step="1"
          value={property.beds ?? ""}
          onChange={(e) =>
            updateProperty(
              "beds",
              e.target.value === ""
                ? null
                : Number(e.target.value)
            )
          }
          style={inputStyle}
        />

        <label
          htmlFor="property-description"
          style={labelStyle}
        >
          Property Description
        </label>

        <textarea
          id="property-description"
          rows={6}
          maxLength={10000}
          value={property.description ?? ""}
          onChange={(e) =>
            updateProperty(
              "description",
              e.target.value
            )
          }
          style={{
            ...inputStyle,
            resize: "vertical",
            fontFamily: "inherit",
          }}
        />

        <label
          htmlFor="property-image"
          style={labelStyle}
        >
          Main Property Image URL
        </label>

        <input
          id="property-image"
          type="url"
          maxLength={2000}
          value={property.image ?? ""}
          onChange={(e) =>
            updateProperty("image", e.target.value)
          }
          style={inputStyle}
        />

        <section
          style={{
            marginTop: 30,
            padding: 20,
            border: "1px solid #e8e1d5",
            borderRadius: 14,
            background: "#faf9f6",
          }}
        >
          <h2
            style={{
              color: "#a88b55",
              marginTop: 0,
            }}
          >
            Property Photos
          </h2>

          {property.image && (
            <div style={{ marginBottom: 24 }}>
              <h3>Main Photo</h3>

              <img
                src={property.image}
                alt="Main property photo"
                style={{
                  width: "100%",
                  maxWidth: 360,
                  height: 200,
                  objectFit: "cover",
                  borderRadius: 10,
                }}
              />
            </div>
          )}

          <h3>
            Existing Photos ({existingImages.length})
          </h3>

          {photosLoading && <p>Loading photos...</p>}

          {galleryError && (
            <p style={{ color: "#b91c1c" }}>
              {galleryError}
            </p>
          )}

          {!photosLoading &&
            !galleryError &&
            existingImages.length === 0 && (
              <p style={{ color: "#777" }}>
                No additional gallery photos yet.
              </p>
            )}

          <div style={galleryStyle}>
            {existingImages.map((img) => (
              <img
                key={img.id}
                src={img.image_url}
                alt="Existing property photo"
                style={imageStyle}
              />
            ))}
          </div>

          <h3 style={{ marginTop: 28 }}>
            Add New Photos ({newPhotos.length}/20)
          </h3>

          <label
            htmlFor="additional-photos"
            style={{
              display: "block",
              padding: 28,
              border: "2px dashed #b99a62",
              borderRadius: 12,
              textAlign: "center",
              cursor:
                saving || !canEdit
                  ? "not-allowed"
                  : "pointer",
              background: "#fff",
              color: "#947748",
              fontWeight: 600,
            }}
          >
            📷 + Add Photos
          </label>

          <input
            id="additional-photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={saving || !canEdit}
            style={{ display: "none" }}
            onChange={(e) => {
              handlePhotoSelection(e.target.files);
              e.target.value = "";
            }}
          />

          <p
            style={{
              fontSize: 13,
              color: "#777",
            }}
          >
            JPG, PNG or WEBP · Maximum 10 MB per photo
          </p>

          <div style={galleryStyle}>
            {photoPreviews.map((url, index) => (
              <div
                key={url}
                style={{ position: "relative" }}
              >
                <img
                  src={url}
                  alt={`New photo ${index + 1}`}
                  style={imageStyle}
                />

                <button
                  type="button"
                  disabled={saving}
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => removeNewPhoto(index)}
                  style={{
                    position: "absolute",
                    top: 7,
                    right: 7,
                    background: "#b91c1c",
                    color: "#fff",
                    border: "none",
                    borderRadius: "50%",
                    width: 30,
                    height: 30,
                    fontSize: 20,
                    cursor: "pointer",
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          {photoError && (
            <p style={{ color: "#b91c1c" }}>
              {photoError}
            </p>
          )}

          {property.status === "active" && (
            <p
              style={{
                color: "#947748",
                fontSize: 14,
                lineHeight: 1.6,
                marginTop: 20,
              }}
            >
              New photos and property changes will
              appear in the listing after administrator
              approval.
            </p>
          )}
        </section>
      </fieldset>

      {!canEdit && (
        <p style={{ color: "#b91c1c" }}>
          This property cannot currently be edited.
        </p>
      )}

      {saveError && (
        <p
          role="alert"
          style={{
            color: "#b91c1c",
            background: "#fff1f1",
            padding: 14,
            borderRadius: 8,
          }}
        >
          {saveError}
        </p>
      )}

      {saveSuccess && (
        <p
          role="status"
          style={{
            color: "#166534",
            background: "#f0fdf4",
            padding: 14,
            borderRadius: 8,
          }}
        >
          {saveSuccess}
        </p>
      )}

      {uploadProgress && (
        <p
          role="status"
          style={{
            color: "#947748",
            textAlign: "center",
            marginTop: 20,
          }}
        >
          {uploadProgress}
        </p>
      )}

      <button
        type="button"
        onClick={saveProperty}
        disabled={saving || !canEdit}
        style={{
          width: "100%",
          padding: 16,
          marginTop: 24,
          background:
            saving || !canEdit
              ? "#999"
              : "#b99a62",
          color: "#fff",
          border: "none",
          borderRadius: 9,
          fontSize: 16,
          fontWeight: 600,
          cursor:
            saving || !canEdit
              ? "not-allowed"
              : "pointer",
        }}
      >
        {saving
          ? "Saving..."
          : property.status === "active"
          ? "Submit Changes for Approval"
          : "Save Property Changes"}
      </button>
    </main>
  );
}
