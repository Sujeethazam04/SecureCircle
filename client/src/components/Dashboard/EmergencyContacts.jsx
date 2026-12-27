import { useEffect, useState } from "react";

import {
  UserPlus,
  Trash2,
  Phone,
  Mail,
  Pencil,
  X,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
} from "../../services/emergencyContactService";

function EmergencyContacts() {

  const [contacts, setContacts] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [editingId, setEditingId] =
    useState(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    relation: "",
    email: "",
  });

  // ============================
  // LOAD CONTACTS
  // ============================

  const loadContacts = async () => {
    try {
      setLoading(true);

      const data =
        await getEmergencyContacts();

      setContacts(
        data.contacts || []
      );
    } catch (error) {
      console.error(
        "LOAD CONTACTS ERROR:",
        error.response?.data ||
          error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to load contacts"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  // ============================
  // INPUT CHANGE
  // ============================

  const handleChange = (e) => {
    const {
      name,
      value,
    } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ============================
  // ADD / UPDATE
  // ============================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.name ||
      !form.phone ||
      !form.relation
    ) {
      toast.error(
        "Name, phone and relation are required"
      );

      return;
    }

    try {
      setSaving(true);

      if (editingId) {

        await updateEmergencyContact(
          editingId,
          form
        );

        toast.success(
          "Contact updated successfully"
        );

      } else {

        await addEmergencyContact(
          form
        );

        toast.success(
          "Contact added successfully"
        );
      }

      resetForm();

      await loadContacts();

    } catch (error) {

      console.error(
        "SAVE CONTACT ERROR:",
        error.response?.data ||
          error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to save contact"
      );

    } finally {
      setSaving(false);
    }
  };

  // ============================
  // EDIT
  // ============================

  const handleEdit = (contact) => {

    setEditingId(
      contact._id
    );

    setForm({
      name: contact.name || "",
      phone: contact.phone || "",
      relation:
        contact.relation || "",
      email: contact.email || "",
    });
  };

  // ============================
  // DELETE
  // ============================

  const handleDelete = async (id) => {

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this emergency contact?"
      );

    if (!confirmed) {
      return;
    }

    try {

      await deleteEmergencyContact(
        id
      );

      toast.success(
        "Contact deleted successfully"
      );

      await loadContacts();

    } catch (error) {

      console.error(
        "DELETE CONTACT ERROR:",
        error.response?.data ||
          error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to delete contact"
      );
    }
  };

  // ============================
  // RESET FORM
  // ============================

  const resetForm = () => {

    setForm({
      name: "",
      phone: "",
      relation: "",
      email: "",
    });

    setEditingId(null);
  };

  // ============================
  // LOADING
  // ============================

  if (loading) {

    return (
      <div className="
        bg-slate-900
        border
        border-slate-800
        rounded-2xl
        p-6
      ">

        <h2 className="
          text-2xl
          font-bold
        ">
          👥 Emergency Contacts
        </h2>

        <p className="
          text-slate-400
          mt-4
        ">
          Loading contacts...
        </p>

      </div>
    );
  }

  // ============================
  // UI
  // ============================

  return (
    <div className="
      bg-slate-900
      border
      border-slate-800
      rounded-2xl
      p-6
    ">

      {/* HEADER */}

      <div className="
        flex
        items-center
        gap-3
        mb-6
      ">

        <div className="
          bg-red-600
          p-3
          rounded-xl
        ">

          <UserPlus
            size={24}
          />

        </div>

        <div>

          <h2 className="
            text-2xl
            font-bold
          ">
            Emergency Contacts
          </h2>

          <p className="
            text-slate-400
            text-sm
          ">
            People who should be notified
            during an emergency.
          </p>

        </div>

      </div>


      {/* FORM */}

      <form
        onSubmit={handleSubmit}
        className="
          bg-slate-800/60
          rounded-2xl
          p-5
          space-y-4
        "
      >

        <h3 className="
          font-semibold
          text-lg
        ">

          {editingId
            ? "Edit Contact"
            : "Add Emergency Contact"}

        </h3>


        {/* NAME */}

        <input
          type="text"
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          className="
            w-full
            bg-slate-900
            border
            border-slate-700
            p-3
            rounded-xl
            outline-none
            focus:border-red-500
          "
        />


        {/* PHONE */}

        <input
          type="tel"
          name="phone"
          placeholder="Phone"
          value={form.phone}
          onChange={handleChange}
          className="
            w-full
            bg-slate-900
            border
            border-slate-700
            p-3
            rounded-xl
            outline-none
            focus:border-red-500
          "
        />


        {/* RELATION */}

        <input
          type="text"
          name="relation"
          placeholder="Relation"
          value={form.relation}
          onChange={handleChange}
          className="
            w-full
            bg-slate-900
            border
            border-slate-700
            p-3
            rounded-xl
            outline-none
            focus:border-red-500
          "
        />


        {/* EMAIL */}

        <input
          type="email"
          name="email"
          placeholder="Email (optional)"
          value={form.email}
          onChange={handleChange}
          className="
            w-full
            bg-slate-900
            border
            border-slate-700
            p-3
            rounded-xl
            outline-none
            focus:border-red-500
          "
        />


        {/* BUTTONS */}

        <div className="
          flex
          flex-wrap
          gap-3
        ">

          <button
            type="submit"
            disabled={saving}
            className="
              bg-green-600
              hover:bg-green-700
              px-5
              py-3
              rounded-xl
              flex
              items-center
              gap-2
              font-semibold
              disabled:opacity-50
            "
          >

            <UserPlus
              size={18}
            />

            {saving
              ? "Saving..."
              : editingId
              ? "Update Contact"
              : "Add Contact"}

          </button>


          {editingId && (

            <button
              type="button"
              onClick={resetForm}
              className="
                bg-slate-700
                hover:bg-slate-600
                px-5
                py-3
                rounded-xl
                flex
                items-center
                gap-2
                font-semibold
              "
            >

              <X
                size={18}
              />

              Cancel

            </button>

          )}

        </div>

      </form>


      {/* CONTACT LIST */}

      <div className="
        mt-6
        space-y-4
      ">

        {contacts.length === 0 ? (

          <div className="
            text-center
            py-8
          ">

            <UserPlus
              size={40}
              className="
                mx-auto
                text-slate-600
              "
            />

            <p className="
              text-slate-400
              mt-3
            ">
              No emergency contacts added.
            </p>

          </div>

        ) : (

          contacts.map((contact) => (

            <div
              key={contact._id}
              className="
                bg-slate-800
                rounded-2xl
                p-5
                flex
                flex-col
                md:flex-row
                md:items-center
                md:justify-between
                gap-4
              "
            >

              {/* INFO */}

              <div>

                <h3 className="
                  text-lg
                  font-bold
                ">
                  {contact.name}
                </h3>

                <p className="
                  text-red-400
                  text-sm
                  mt-1
                ">
                  {contact.relation}
                </p>


                <div className="
                  flex
                  items-center
                  gap-2
                  text-slate-400
                  text-sm
                  mt-3
                ">

                  <Phone
                    size={16}
                  />

                  {contact.phone}

                </div>


                {contact.email && (

                  <div className="
                    flex
                    items-center
                    gap-2
                    text-slate-400
                    text-sm
                    mt-2
                  ">

                    <Mail
                      size={16}
                    />

                    {contact.email}

                  </div>

                )}

              </div>


              {/* ACTIONS */}

              <div className="
                flex
                gap-2
              ">

                <button
                  onClick={() =>
                    handleEdit(contact)
                  }
                  className="
                    bg-blue-600
                    hover:bg-blue-700
                    p-3
                    rounded-xl
                    transition
                  "
                  title="Edit contact"
                >

                  <Pencil
                    size={18}
                  />

                </button>


                <button
                  onClick={() =>
                    handleDelete(
                      contact._id
                    )
                  }
                  className="
                    bg-red-600
                    hover:bg-red-700
                    p-3
                    rounded-xl
                    transition
                  "
                  title="Delete contact"
                >

                  <Trash2
                    size={18}
                  />

                </button>

              </div>

            </div>

          ))

        )}

      </div>

    </div>
  );
}

export default EmergencyContacts;