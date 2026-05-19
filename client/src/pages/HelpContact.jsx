import React, { useState } from "react";
import { useCreateContactMessageMutation, useGetMyMessagesQuery } from "../redux/api/contactApiSlice";
import { FiMail, FiMessageSquare, FiChevronDown, FiChevronUp, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { toast } from "react-toastify";
import { FaMapMarkerAlt, FaPhone, FaEnvelope, FaClock, FaInbox, FaTag, FaFlag, FaHourglassHalf, FaReply , FaCheckCircle} from 'react-icons/fa';
import { useSelector } from "react-redux";

const HelpContact = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [createContactMessage, { isLoading, isSuccess, isError, error }] = useCreateContactMessageMutation();
  const [activeTab, setActiveTab] = useState("contact");
  const [formData, setFormData] = useState({
    name: userInfo?.username || "",
    email: userInfo?.email || "",
    phone: "",
    subject: "",
    message: "",
    category: "general",
    priority: "medium",
  });
  const [formErrors, setFormErrors] = useState({});
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [mySearch, setMySearch] = useState('');
  const [myCategory, setMyCategory] = useState('all');
  const [myPriority, setMyPriority] = useState('all');
  const [myStatus, setMyStatus] = useState('all');
  const { data: myMessages = [], isLoading: loadingMyMessages } = useGetMyMessagesQuery();

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email is invalid";
    }
    if (!formData.subject.trim()) errors.subject = "Subject is required";
    if (!formData.message.trim()) errors.message = "Message is required";
    if (formData.phone && !/^\+?[0-9\s\-()]{7,20}$/.test(formData.phone)) {
      errors.phone = "Please enter a valid phone number";
    }
    if (!formData.category) errors.category = "Category is required";
    if (!formData.priority) errors.priority = "Priority is required";
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length === 0) {
      try {
        await createContactMessage(formData).unwrap();
        // Clear form on success
        setFormData({
          name: "",
          email: "",
          phone: "",
          subject: "",
          message: "",
          category: "general",
          priority: "medium",
        });
        setFormErrors({});
        toast.success("Message sent successfully!");
      } catch (err) {
        // Handle any errors from the API
        toast.error(err?.data?.message || "Failed to send message. Please try again.");
      }
    } else {
      setFormErrors(errors);
    }
  };

  const faqs = [
    {
      question: "How do I track my order?",
      answer: "You can track your order by logging into your account and visiting the 'Orders' section. You'll find detailed tracking information and updates about your package's journey.",
    },
    {
      question: "What is your return policy?",
      answer: "We offer a 30-day return policy for most items. Items must be in their original condition with all tags attached. Please contact our support team to initiate a return.",
    },
    {
      question: "How can I change my shipping address?",
      answer: "You can update your shipping address in your account settings. For orders that have already been placed, please contact our support team immediately.",
    },
    {
      question: "Do you offer international shipping?",
      answer: "Yes, we ship to most countries worldwide. Shipping costs and delivery times vary depending on the destination. You can check the estimated delivery time during checkout.",
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept all major credit cards, PayPal, and various local payment methods depending on your region. All transactions are secure and encrypted.",
    },
  ];

  // Filtering logic for My Messages
  const filteredMyMessages = (myMessages || []).filter(msg => {
    const matchesSearch =
      msg.subject.toLowerCase().includes(mySearch.toLowerCase()) ||
      msg.message.toLowerCase().includes(mySearch.toLowerCase());
    const matchesCategory = myCategory === 'all' || msg.category === myCategory;
    const matchesPriority = myPriority === 'all' || msg.priority === myPriority;
    const matchesStatus = myStatus === 'all' || msg.status === myStatus;
    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Help & Support</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            How can we help you today?
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab("contact")}
              className={`flex-1 py-4 px-6 text-center font-medium transition-all duration-300 ${
                activeTab === "contact"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <FiMail className="inline-block mr-2" />
              Contact Us
            </button>
            <button
              onClick={() => setActiveTab("my")}
              className={`flex-1 py-4 px-6 text-center font-medium transition-all duration-300 ${
                activeTab === "my"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <FaInbox className="inline-block mr-2" />
              My Messages
            </button>
            <button
              onClick={() => setActiveTab("faq")}
              className={`flex-1 py-4 px-6 text-center font-medium transition-all duration-300 ${
                activeTab === "faq"
                  ? "text-indigo-600 border-b-2 border-indigo-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <FiMessageSquare className="inline-block mr-2" />
              FAQ
            </button>
          </div>

          <div className="p-6">
            {activeTab === "contact" ? (
              <>
                {/* Contact Information Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                  <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                        <FaPhone className="w-6 h-6 text-indigo-600" />
                      </div>
                      <h3 className="text-xl font-semibold ml-4">Phone</h3>
                    </div>
                    <p className="text-gray-600">+1 (555) 123-4567</p>
                    <p className="text-gray-600">Mon-Fri: 9:00 AM - 6:00 PM</p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                        <FaEnvelope className="w-6 h-6 text-indigo-600" />
                      </div>
                      <h3 className="text-xl font-semibold ml-4">Email</h3>
                    </div>
                    <p className="text-gray-600">support@aismartmall.com</p>
                    <p className="text-gray-600">24/7 Support Available</p>
                  </div>

                  <div className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                        <FaClock className="w-6 h-6 text-indigo-600" />
                      </div>
                      <h3 className="text-xl font-semibold ml-4">Working Hours</h3>
                    </div>
                    <p className="text-gray-600">Monday - Friday: 9:00 AM - 6:00 PM</p>
                    <p className="text-gray-600">Saturday: 10:00 AM - 4:00 PM</p>
                  </div>
                </div>

                {/* Location Section */}
                <div className="mb-16">
                  <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    <div className="grid grid-cols-1 lg:grid-cols-2">
                      {/* Map */}
                      <div className="h-[400px] lg:h-[500px]">
                        <iframe
                          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3022.2155710122!2d-73.987844924164!3d40.757978971389!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c25855c6480299%3A0x55194ec5a1ae072e!2sTimes%20Square!5e0!3m2!1sen!2sus!4v1700000000000!5m2!1sen!2sus"
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          allowFullScreen=""
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          className="w-full h-full"
                        ></iframe>
                      </div>

                      {/* Location Info */}
                      <div className="p-8">
                        <div className="flex items-center mb-6">
                          <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                            <FaMapMarkerAlt className="w-6 h-6 text-indigo-600" />
                          </div>
                          <h2 className="text-2xl font-bold ml-4">Our Location</h2>
                        </div>
                        
                        <div className="space-y-6">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Headquarters</h3>
                            <p className="text-gray-600">
                              123 AI Street, Tech City<br />
                              New York, NY 10001<br />
                              United States
                            </p>
                          </div>

                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Getting Here</h3>
                            <p className="text-gray-600">
                              We're conveniently located in the heart of the city, easily accessible by public transportation.
                            </p>
                          </div>

                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">Parking</h3>
                            <p className="text-gray-600">
                              Free parking available in our underground garage. Please check in at the reception desk.
                            </p>
                          </div>

                          <div className="pt-4">
                            <a
                              href="https://maps.google.com"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                            >
                              <FaMapMarkerAlt className="mr-2" />
                              Get Directions
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contact Form */}
                <div className="bg-white rounded-2xl shadow-lg p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Send us a Message</h2>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                          Name
                        </label>
                        <input
                          type="text"
                          name="name"
                          id="name"
                          value={formData.name}
                          onChange={handleChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                            formErrors.name ? "border-red-300" : "border-gray-300"
                          }`}
                          placeholder="Your name"
                        />
                        {formErrors.name && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.name}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          name="email"
                          id="email"
                          value={formData.email}
                          onChange={handleChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                            formErrors.email ? "border-red-300" : "border-gray-300"
                          }`}
                          placeholder="Your email"
                        />
                        {formErrors.email && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.email}</p>
                        )}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        id="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${formErrors.phone ? "border-red-300" : "border-gray-300"}`}
                        placeholder="Your phone number (optional)"
                        aria-describedby="phone-help"
                      />
                      <p id="phone-help" className="text-xs text-gray-500 mt-1">
                        We'll reply via email, but if needed, we may call you for full support.
                      </p>
                      {formErrors.phone && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.phone}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                        Message Category
                      </label>
                      <select
                        name="category"
                        id="category"
                        value={formData.category}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      >
                        <option value="general">General</option>
                        <option value="support">Support</option>
                        <option value="complaint">Complaint</option>
                        <option value="suggestion">Suggestion</option>
                        <option value="other">Other</option>
                      </select>
                      {formErrors.category && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.category}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                        Priority
                      </label>
                      <select
                        name="priority"
                        id="priority"
                        value={formData.priority}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        required
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      {formErrors.priority && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.priority}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-1">
                        Subject
                      </label>
                      <input
                        type="text"
                        name="subject"
                        id="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                          formErrors.subject ? "border-red-300" : "border-gray-300"
                        }`}
                        placeholder="Subject"
                      />
                      {formErrors.subject && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.subject}</p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                        Message
                      </label>
                      <textarea
                        name="message"
                        id="message"
                        rows="4"
                        value={formData.message}
                        onChange={handleChange}
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                          formErrors.message ? "border-red-300" : "border-gray-300"
                        }`}
                        placeholder="Your message"
                      ></textarea>
                      {formErrors.message && (
                        <p className="mt-1 text-sm text-red-600">{formErrors.message}</p>
                      )}
                    </div>
                    <div>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className={`w-full bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition-colors ${
                          isLoading ? "opacity-75 cursor-not-allowed" : ""
                        }`}
                      >
                        {isLoading ? "Sending..." : "Send Message"}
                      </button>
                    </div>
                  </form>
                </div>
              </>
            ) : activeTab === 'my' ? (
              <div>
                <div className="flex flex-wrap gap-2 mb-4">
                  {/* Category filter */}
                  {['all', 'general', 'support', 'complaint', 'suggestion', 'other'].map(cat => (
                    <button
                      key={cat}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${myCategory === cat ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                      onClick={() => setMyCategory(cat)}
                    >
                      <FaTag className="inline mr-1" /> {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </button>
                  ))}
                  {/* Priority filter */}
                  {['all', 'high', 'medium', 'low'].map(pri => (
                    <button
                      key={pri}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${myPriority === pri ? 'bg-yellow-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                      onClick={() => setMyPriority(pri)}
                    >
                      <FaFlag className="inline mr-1" /> {pri.charAt(0).toUpperCase() + pri.slice(1)}
                    </button>
                  ))}
                  {/* Status filter */}
                  {['all', 'unread', 'read', 'replied'].map(stat => (
                    <button
                      key={stat}
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${myStatus === stat ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                      onClick={() => setMyStatus(stat)}
                    >
                      <FaCheckCircle className="inline mr-1" /> {stat.charAt(0).toUpperCase() + stat.slice(1)}
                    </button>
                  ))}
                  <input
                    type="text"
                    placeholder="Search..."
                    className="ml-2 px-3 py-1 border rounded-lg text-sm"
                    value={mySearch}
                    onChange={e => setMySearch(e.target.value)}
                  />
                </div>
                {loadingMyMessages ? (
                  <div className="text-center py-8">Loading...</div>
                ) : filteredMyMessages.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No messages found.</div>
                ) : (
                  <div className="space-y-6">
                    {filteredMyMessages.map(msg => (
                      <div key={msg._id} className="bg-white rounded-lg shadow p-4">
                        <div className="flex justify-between items-center mb-2">
                          <div>
                            <span className="font-semibold text-gray-900">{msg.subject}</span>
                            <span className="ml-2 text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">{msg.category}</span>
                            <span className="ml-2 text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-800">{msg.priority}</span>
                            <span className="ml-2 text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">{msg.status}</span>
                          </div>
                          <div className="text-xs text-gray-500">{new Date(msg.createdAt).toLocaleString()}</div>
                        </div>
                        <div className="mb-2 text-gray-700 whitespace-pre-line">{msg.message}</div>
                        {/* Replies timeline/chat */}
                        {msg.replies && msg.replies.length > 0 && (
                          <div className="mt-4 border-t pt-2">
                            <div className="font-semibold text-sm text-gray-700 mb-2">Admin Replies:</div>
                            <div className="space-y-2">
                              {msg.replies.map((rep, idx) => (
                                <div key={idx} className="flex items-start space-x-2">
                                  <div className="flex-shrink-0">
                                    <FaReply className="text-indigo-500 mt-1" />
                                  </div>
                                  <div>
                                    <div className="bg-indigo-50 rounded-lg px-3 py-2 text-sm text-gray-900">
                                      {rep.message}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                      {rep.repliedBy?.username || 'Admin'} &middot; {new Date(rep.repliedAt).toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="max-w-3xl mx-auto">
                <div className="space-y-4">
                  {faqs.map((faq, index) => (
                    <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden">
                      <button
                        className="w-full flex justify-between items-center p-6 text-left hover:bg-gray-50 transition-colors"
                        onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                      >
                        <span className="font-medium text-gray-900">{faq.question}</span>
                        {expandedFaq === index ? (
                          <FiChevronUp className="text-gray-500" />
                        ) : (
                          <FiChevronDown className="text-gray-500" />
                        )}
                      </button>
                      {expandedFaq === index && (
                        <div className="p-6 bg-gray-50 border-t">
                          <p className="text-gray-700">{faq.answer}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpContact; 